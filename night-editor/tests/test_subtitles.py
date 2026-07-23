from pathlib import Path

import pytest
from pydantic import ValidationError

from night_editor.assemble import Cut, EditPlan
from night_editor.select import SelectedSegment
from night_editor.subtitles import (
    SubtitleStyle,
    group_words_into_cues,
    remap_cues_to_timeline,
)
from night_editor.transcribe import Transcript, Word


def test_valid_style_presets() -> None:
    style = SubtitleStyle(font_size=48, placement="bottom-center", font_color="#FFFFFF", font_family="Poppins")
    x, y = style.resolved_position()
    assert 0.0 <= x <= 1.0
    assert 0.0 <= y <= 1.0


def test_valid_style_custom_placement() -> None:
    style = SubtitleStyle(font_size=48, placement="50%,90%", font_color="#000000", font_family="Arial")
    assert style.resolved_position() == pytest.approx((0.5, 0.9))


@pytest.mark.parametrize(
    "kwargs",
    [
        dict(font_size=300, placement="bottom-center", font_color="#FFFFFF", font_family="Poppins"),
        dict(font_size=48, placement="nowhere", font_color="#FFFFFF", font_family="Poppins"),
        dict(font_size=48, placement="bottom-center", font_color="white", font_family="Poppins"),
        dict(font_size=48, placement="150%,50%", font_color="#FFFFFF", font_family="Poppins"),
    ],
)
def test_invalid_styles_rejected(kwargs) -> None:
    with pytest.raises(ValidationError):
        SubtitleStyle(**kwargs)


def test_group_words_into_cues_splits_on_gap() -> None:
    words = [
        Word(start=0.0, end=0.4, text="hey"),
        Word(start=0.5, end=0.9, text="there"),
        Word(start=3.0, end=3.4, text="new"),
        Word(start=3.5, end=3.9, text="cue"),
    ]
    cues = group_words_into_cues(words, max_gap_s=0.6)

    assert len(cues) == 2
    assert cues[0].text == "hey there"
    assert cues[1].text == "new cue"


def _cut(role, path, source_in, source_out, timeline_start):
    duration = source_out - source_in
    return Cut(
        role=role,
        source_path=path,
        source_in=source_in,
        source_out=source_out,
        timeline_start=timeline_start,
        timeline_end=timeline_start + duration,
    )


def test_remap_cues_shifts_source_time_to_timeline_time() -> None:
    clip_a = Path("/videos/a.mp4")
    clip_b = Path("/videos/b.mp4")

    # b.mp4 is the hook, trimmed to [10, 12] and placed at the start of the timeline.
    hook_cut = _cut("hook", clip_b, 10.0, 12.0, timeline_start=0.0)
    # a.mp4 plays in full starting where the hook ends.
    body_cut = _cut("body", clip_a, 0.0, 5.0, timeline_start=2.0)

    plan = EditPlan(
        cuts=[hook_cut, body_cut],
        hook=SelectedSegment(clip_path=clip_b, start=10.0, end=12.0, reason="ai", explanation="x"),
        cliffhanger=SelectedSegment(clip_path=clip_a, start=3.0, end=5.0, reason="ai", explanation="x"),
    )

    transcripts = {
        clip_b: Transcript(clip_path=clip_b, words=[Word(start=10.2, end=10.6, text="hey")]),
        clip_a: Transcript(clip_path=clip_a, words=[Word(start=1.0, end=1.4, text="world")]),
    }

    cues = remap_cues_to_timeline(plan, transcripts)

    # "hey" was at 10.2 in clip_b, hook cut starts at source 10.0 -> timeline 0.0,
    # so offset is -10.0; 10.2 - 10.0 = 0.2 on the timeline.
    hey_cue = next(c for c in cues if c.text == "hey")
    assert hey_cue.timeline_start == pytest.approx(0.2)

    # "world" was at 1.0 in clip_a, body cut starts at source 0.0 -> timeline 2.0,
    # so offset is +2.0; 1.0 + 2.0 = 3.0 on the timeline.
    world_cue = next(c for c in cues if c.text == "world")
    assert world_cue.timeline_start == pytest.approx(3.0)


def test_remap_excludes_words_outside_cut_window() -> None:
    clip_a = Path("/videos/a.mp4")
    # Only the [0, 2] window of clip_a is used in the edit.
    body_cut = _cut("body", clip_a, 0.0, 2.0, timeline_start=0.0)

    plan = EditPlan(
        cuts=[body_cut],
        hook=SelectedSegment(clip_path=clip_a, start=0.0, end=1.0, reason="ai", explanation="x"),
        cliffhanger=SelectedSegment(clip_path=clip_a, start=0.0, end=1.0, reason="ai", explanation="x"),
    )
    transcripts = {
        clip_a: Transcript(
            clip_path=clip_a,
            words=[
                Word(start=0.5, end=0.9, text="in"),
                Word(start=5.0, end=5.4, text="out"),
            ],
        )
    }

    cues = remap_cues_to_timeline(plan, transcripts)

    assert [c.text for c in cues] == ["in"]
