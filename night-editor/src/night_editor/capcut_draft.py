"""Writes a CapCut draft project directly to the drafts folder.

CapCut has no official editing API. This writes `draft_content.json` and
`draft_meta_info.json` in the reverse-engineered format CapCut/JianYing
drafts use, based on publicly documented community research (not an official
spec). The schema shifts between CapCut versions.

IMPORTANT: this has NOT been validated against a real CapCut install yet.
Per the project plan, the very first thing to do on your machine is generate
a small test draft (see the smoke-test command in the README) and confirm it
opens correctly in your CapCut. If it doesn't, the schema in
`build_draft_content` / `build_draft_meta_info` is what needs adjusting — everything upstream
(sequencing, transcription, hook selection, subtitle timing) is independent
of this file and does not need to change.
"""

from __future__ import annotations

import json
import time
import uuid
from pathlib import Path

from night_editor.assemble import EditPlan
from night_editor.subtitles import SubtitleCue, SubtitleStyle

_DRAFT_VERSION = 360000  # CapCut International, approx. 3.6+ draft schema version
_DEFAULT_FPS = 30.0
_DEFAULT_CANVAS = (1080, 1920)  # 9:16, typical short-form output


def _uid() -> str:
    return str(uuid.uuid4()).upper()


def _us(seconds: float) -> int:
    """Seconds to microseconds, CapCut's internal time unit."""
    return int(round(seconds * 1_000_000))


def _video_material(clip_path: Path) -> tuple[dict, str]:
    material_id = _uid()
    material = {
        "id": material_id,
        "type": "video",
        "material_name": clip_path.name,
        "path": str(clip_path),
        "duration": 0,  # CapCut re-probes on load; source_timerange drives trims
        "has_audio": True,
        "width": _DEFAULT_CANVAS[0],
        "height": _DEFAULT_CANVAS[1],
        "crop": {"upper_left_x": 0, "upper_left_y": 0, "lower_right_x": 1, "lower_right_y": 1},
    }
    return material, material_id


def _text_material(cue: SubtitleCue, style: SubtitleStyle) -> tuple[dict, str]:
    material_id = _uid()
    x, y = style.resolved_position()
    material = {
        "id": material_id,
        "type": "text",
        "content": cue.text,
        "font_size": style.font_size,
        "font_family": style.font_family,
        "text_color": style.font_color,
        "alignment": 1,  # center
        "position": {"x": x, "y": y},
    }
    return material, material_id


def _video_segment(material_id: str, cut) -> dict:
    return {
        "id": _uid(),
        "material_id": material_id,
        "source_timerange": {
            "start": _us(cut.source_in),
            "duration": _us(cut.source_duration),
        },
        "target_timerange": {
            "start": _us(cut.timeline_start),
            "duration": _us(cut.timeline_duration),
        },
        "speed": 1.0,
        "clip": {
            "alpha": 1.0,
            "rotation": 0.0,
            "scale": {"x": 1.0, "y": 1.0},
            "transform": {"x": 0.0, "y": 0.0},
        },
        "enable_adjust": True,
    }


def _text_segment(material_id: str, cue: SubtitleCue) -> dict:
    return {
        "id": _uid(),
        "material_id": material_id,
        "target_timerange": {
            "start": _us(cue.timeline_start),
            "duration": _us(cue.timeline_end - cue.timeline_start),
        },
    }


def build_draft_content(
    edit_plan: EditPlan,
    cues: list[SubtitleCue],
    style: SubtitleStyle,
    fps: float = _DEFAULT_FPS,
    canvas: tuple[int, int] = _DEFAULT_CANVAS,
) -> dict:
    video_materials: list[dict] = []
    video_segments: list[dict] = []
    for cut in edit_plan.cuts:
        material, material_id = _video_material(cut.source_path)
        video_materials.append(material)
        video_segments.append(_video_segment(material_id, cut))

    text_materials: list[dict] = []
    text_segments: list[dict] = []
    for cue in cues:
        material, material_id = _text_material(cue, style)
        text_materials.append(material)
        text_segments.append(_text_segment(material_id, cue))

    return {
        "id": _uid(),
        "version": _DRAFT_VERSION,
        "canvas_config": {"width": canvas[0], "height": canvas[1], "ratio": "9:16"},
        "fps": fps,
        "duration": _us(edit_plan.total_duration),
        "create_time": int(time.time()),
        "update_time": int(time.time()),
        "materials": {
            "videos": video_materials,
            "texts": text_materials,
            "audios": [],
            "canvases": [],
            "speeds": [{"id": _uid(), "speed": 1.0, "type": "speed"}],
            "sound_channel_mappings": [],
            "vocal_separations": [],
        },
        "tracks": [
            {"id": _uid(), "type": "video", "attribute": 0, "flag": 0, "segments": video_segments},
            {"id": _uid(), "type": "text", "attribute": 0, "flag": 0, "segments": text_segments},
        ],
        "relationships": [],
        "mutable_config": None,
        "source": "night-editor",
    }


def build_draft_meta_info(project_name: str, draft_id: str, draft_folder: Path, edit_plan: EditPlan) -> dict:
    now_us = int(time.time() * 1_000_000)
    materials = [
        {"file_Path": str(cut.source_path), "extra_info": cut.source_path.name}
        for cut in edit_plan.cuts
    ]
    return {
        "draft_id": draft_id,
        "draft_name": project_name,
        "draft_fold_path": str(draft_folder),
        "draft_root_path": str(draft_folder.parent),
        "draft_cover": "",
        "tm_draft_create": now_us,
        "tm_draft_modified": now_us,
        "draft_materials": materials,
        "draft_is_ai_shorts": False,
    }


def write_draft(
    edit_plan: EditPlan,
    cues: list[SubtitleCue],
    style: SubtitleStyle,
    drafts_dir: Path,
    project_name: str,
) -> Path:
    """Writes a new draft folder under drafts_dir. Returns the folder path."""
    draft_id = _uid()
    draft_folder = drafts_dir / project_name
    draft_folder.mkdir(parents=True, exist_ok=True)

    content = build_draft_content(edit_plan, cues, style)
    meta = build_draft_meta_info(project_name, draft_id, draft_folder, edit_plan)

    (draft_folder / "draft_content.json").write_text(json.dumps(content, indent=2))
    (draft_folder / "draft_meta_info.json").write_text(json.dumps(meta, indent=2))

    return draft_folder
