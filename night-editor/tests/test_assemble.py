from pathlib import Path

import pytest

from night_editor.assemble import assemble_edit_plan
from night_editor.ingest import Clip, ClipProbe
from night_editor.select import HookSelection, SelectedSegment


def _clip(name: str, order: int, duration: float) -> Clip:
    return Clip(
        path=Path(f"/videos/{name}"),
        order=order,
        sequence_key=order,
        probe=ClipProbe(duration_s=duration, fps=30.0, width=1080, height=1920, has_audio=True),
    )


def _selection(clips: list[Clip]) -> HookSelection:
    hook = SelectedSegment(
        clip_path=clips[1].path,
        start=1.0,
        end=3.0,
        reason="heuristic-speech",
        explanation="test hook",
    )
    cliffhanger = SelectedSegment(
        clip_path=clips[-1].path,
        start=2.0,
        end=4.0,
        reason="heuristic-speech",
        explanation="test cliffhanger",
    )
    return HookSelection(hook=hook, cliffhanger=cliffhanger)


def test_order_is_hook_then_full_sequence_then_cliffhanger() -> None:
    clips = [_clip("a.mp4", 0, 5.0), _clip("b.mp4", 1, 6.0), _clip("c.mp4", 2, 4.0)]
    selection = _selection(clips)

    plan = assemble_edit_plan(clips, selection)

    roles = [c.role for c in plan.cuts]
    assert roles == ["hook", "body", "body", "body", "cliffhanger"]
    assert plan.cuts[1].source_path == clips[0].path
    assert plan.cuts[2].source_path == clips[1].path
    assert plan.cuts[3].source_path == clips[2].path


def test_timeline_is_contiguous_with_no_gaps() -> None:
    clips = [_clip("a.mp4", 0, 5.0), _clip("b.mp4", 1, 6.0), _clip("c.mp4", 2, 4.0)]
    selection = _selection(clips)

    plan = assemble_edit_plan(clips, selection)

    for prev, nxt in zip(plan.cuts, plan.cuts[1:]):
        assert prev.timeline_end == pytest.approx(nxt.timeline_start)

    assert plan.cuts[0].timeline_start == 0.0
    assert plan.total_duration == pytest.approx(plan.cuts[-1].timeline_end)


def test_hook_and_cliffhanger_durations_match_selection() -> None:
    clips = [_clip("a.mp4", 0, 5.0), _clip("b.mp4", 1, 6.0), _clip("c.mp4", 2, 4.0)]
    selection = _selection(clips)

    plan = assemble_edit_plan(clips, selection)

    hook_cut = plan.cuts[0]
    assert hook_cut.source_in == 1.0
    assert hook_cut.source_out == 3.0
    assert hook_cut.timeline_duration == pytest.approx(2.0)

    cliffhanger_cut = plan.cuts[-1]
    assert cliffhanger_cut.source_in == 2.0
    assert cliffhanger_cut.source_out == 4.0
    assert cliffhanger_cut.timeline_duration == pytest.approx(2.0)


def test_unprobed_clip_raises() -> None:
    clips = [
        Clip(path=Path("/videos/a.mp4"), order=0, sequence_key=0, probe=None),
    ]
    selection = _selection([clips[0], clips[0]])

    with pytest.raises(ValueError):
        assemble_edit_plan(clips, selection)
