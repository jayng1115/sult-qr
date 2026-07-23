import json
from pathlib import Path

from night_editor.assemble import Cut, EditPlan
from night_editor.capcut_draft import build_draft_content, build_draft_meta_info, write_draft
from night_editor.select import SelectedSegment
from night_editor.subtitles import SubtitleCue, SubtitleStyle


def _sample_plan() -> EditPlan:
    clip_a = Path("/videos/a.mp4")
    clip_b = Path("/videos/b.mp4")
    cuts = [
        Cut(role="hook", source_path=clip_b, source_in=10.0, source_out=12.0, timeline_start=0.0, timeline_end=2.0),
        Cut(role="body", source_path=clip_a, source_in=0.0, source_out=5.0, timeline_start=2.0, timeline_end=7.0),
        Cut(role="body", source_path=clip_b, source_in=0.0, source_out=12.0, timeline_start=7.0, timeline_end=19.0),
        Cut(role="cliffhanger", source_path=clip_a, source_in=3.0, source_out=5.0, timeline_start=19.0, timeline_end=21.0),
    ]
    return EditPlan(
        cuts=cuts,
        hook=SelectedSegment(clip_path=clip_b, start=10.0, end=12.0, reason="ai", explanation="x"),
        cliffhanger=SelectedSegment(clip_path=clip_a, start=3.0, end=5.0, reason="ai", explanation="x"),
    )


def _style() -> SubtitleStyle:
    return SubtitleStyle(font_size=48, placement="bottom-center", font_color="#FFFFFF", font_family="Poppins")


def test_build_draft_content_has_one_segment_per_cut_and_cue() -> None:
    plan = _sample_plan()
    cues = [
        SubtitleCue(timeline_start=0.2, timeline_end=1.0, text="hey there"),
        SubtitleCue(timeline_start=5.0, timeline_end=6.0, text="watch this"),
    ]

    content = build_draft_content(plan, cues, _style())

    video_track = next(t for t in content["tracks"] if t["type"] == "video")
    text_track = next(t for t in content["tracks"] if t["type"] == "text")

    assert len(video_track["segments"]) == len(plan.cuts)
    assert len(text_track["segments"]) == len(cues)
    assert len(content["materials"]["videos"]) == len(plan.cuts)
    assert len(content["materials"]["texts"]) == len(cues)

    # duration is total edit length in microseconds
    assert content["duration"] == round(plan.total_duration * 1_000_000)


def test_build_draft_content_timerange_conversion() -> None:
    plan = _sample_plan()
    content = build_draft_content(plan, [], _style())

    video_track = next(t for t in content["tracks"] if t["type"] == "video")
    first_segment = video_track["segments"][0]

    assert first_segment["source_timerange"]["start"] == 10_000_000
    assert first_segment["source_timerange"]["duration"] == 2_000_000
    assert first_segment["target_timerange"]["start"] == 0
    assert first_segment["target_timerange"]["duration"] == 2_000_000


def test_subtitle_style_applied_to_text_materials() -> None:
    plan = _sample_plan()
    cues = [SubtitleCue(timeline_start=0.0, timeline_end=1.0, text="hi")]
    style = SubtitleStyle(font_size=72, placement="top-center", font_color="#00FF00", font_family="Impact")

    content = build_draft_content(plan, cues, style)

    text_material = content["materials"]["texts"][0]
    assert text_material["font_size"] == 72
    assert text_material["font_family"] == "Impact"
    assert text_material["text_color"] == "#00FF00"


def test_build_draft_meta_info_lists_source_files() -> None:
    plan = _sample_plan()
    meta = build_draft_meta_info("night-edit-test", "draft-id-123", Path("/drafts/night-edit-test"), plan)

    assert meta["draft_id"] == "draft-id-123"
    assert meta["draft_name"] == "night-edit-test"
    assert len(meta["draft_materials"]) == len(plan.cuts)


def test_write_draft_creates_valid_json_files(tmp_path: Path) -> None:
    plan = _sample_plan()
    cues = [SubtitleCue(timeline_start=0.0, timeline_end=1.0, text="hi")]

    draft_folder = write_draft(plan, cues, _style(), tmp_path, "night-edit-test")

    assert draft_folder == tmp_path / "night-edit-test"
    content_file = draft_folder / "draft_content.json"
    meta_file = draft_folder / "draft_meta_info.json"
    assert content_file.exists()
    assert meta_file.exists()

    json.loads(content_file.read_text())
    json.loads(meta_file.read_text())
