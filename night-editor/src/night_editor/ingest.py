"""Locates raw footage and orders it by filename convention."""

from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

from pydantic import BaseModel

from night_editor.config import FilenameSequenceConfig


class ClipProbe(BaseModel):
    duration_s: float
    fps: float
    width: int
    height: int
    has_audio: bool


class Clip(BaseModel):
    path: Path
    order: int
    sequence_key: int | None  # None means it was placed by mtime fallback
    probe: ClipProbe | None = None


def _sequence_key(stem: str, patterns: list[str]) -> int | None:
    for pattern in patterns:
        match = re.search(pattern, stem, flags=re.IGNORECASE)
        if match:
            return int(match.group(1))
    return None


def discover_clips(input_dir: Path, cfg: FilenameSequenceConfig) -> list[Clip]:
    """Find video files in input_dir and order them.

    Files whose name matches a sequence pattern are sorted by the extracted
    number. Files that match none of the patterns are appended afterwards,
    ordered by modification time, and logged as such by the caller.
    """
    exts = {e.lower() for e in cfg.video_extensions}
    candidates = [p for p in input_dir.iterdir() if p.is_file() and p.suffix.lower() in exts]

    keyed: list[tuple[int, Path]] = []
    unkeyed: list[Path] = []
    for path in candidates:
        key = _sequence_key(path.stem, cfg.patterns)
        if key is None:
            unkeyed.append(path)
        else:
            keyed.append((key, path))

    keyed.sort(key=lambda item: (item[0], item[1].name))
    unkeyed.sort(key=lambda p: p.stat().st_mtime)

    clips: list[Clip] = []
    for order, (key, path) in enumerate(keyed):
        clips.append(Clip(path=path, order=order, sequence_key=key))
    for offset, path in enumerate(unkeyed):
        clips.append(Clip(path=path, order=len(keyed) + offset, sequence_key=None))

    return clips


def probe_clip(path: Path) -> ClipProbe:
    """Runs ffprobe on a clip. Requires ffmpeg/ffprobe on PATH."""
    cmd = [
        "ffprobe",
        "-v", "error",
        "-print_format", "json",
        "-show_format",
        "-show_streams",
        str(path),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True, check=True)
    data = json.loads(result.stdout)

    video_stream = next(s for s in data["streams"] if s["codec_type"] == "video")
    has_audio = any(s["codec_type"] == "audio" for s in data["streams"])

    num, den = video_stream.get("r_frame_rate", "30/1").split("/")
    fps = float(num) / float(den) if float(den) else 0.0

    return ClipProbe(
        duration_s=float(data["format"]["duration"]),
        fps=fps,
        width=int(video_stream["width"]),
        height=int(video_stream["height"]),
        has_audio=has_audio,
    )


def probe_all(clips: list[Clip]) -> list[Clip]:
    """Returns a new list with `probe` populated for every clip."""
    return [clip.model_copy(update={"probe": probe_clip(clip.path)}) for clip in clips]
