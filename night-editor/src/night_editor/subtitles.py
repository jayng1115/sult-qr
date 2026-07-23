"""Subtitle styling (per-run input) and cue timing.

Cue timing is the tricky part: Whisper gives word timestamps relative to each
*source* clip, but cuts get reordered and trimmed onto the *output* timeline
(hook first, then the full sequence, then cliffhanger — see assemble.py).
`remap_cues_to_timeline` walks the edit plan's cuts and shifts each
overlapping word from source-clip time to output-timeline time.
"""

from __future__ import annotations

import re
from pathlib import Path

from pydantic import BaseModel, field_validator

from night_editor.assemble import EditPlan
from night_editor.transcribe import Transcript, Word

_HEX_COLOR = re.compile(r"^#[0-9A-Fa-f]{6}$")
_PRESET_POSITIONS = {
    "bottom-center": (0.5, 0.85),
    "top-center": (0.5, 0.12),
    "middle-center": (0.5, 0.5),
}


class SubtitleStyle(BaseModel):
    font_size: int
    placement: str
    font_color: str
    font_family: str

    @field_validator("font_size")
    @classmethod
    def _font_size_in_range(cls, v: int) -> int:
        if not (8 <= v <= 200):
            raise ValueError("font_size must be between 8 and 200")
        return v

    @field_validator("font_color")
    @classmethod
    def _color_is_hex(cls, v: str) -> str:
        if not _HEX_COLOR.match(v):
            raise ValueError(f"font_color must be a hex color like #FFFFFF, got {v!r}")
        return v

    @field_validator("placement")
    @classmethod
    def _placement_is_valid(cls, v: str) -> str:
        if v in _PRESET_POSITIONS:
            return v
        if "," in v:
            x_str, y_str = v.split(",", 1)
            x, y = _parse_percent(x_str), _parse_percent(y_str)
            if not (0.0 <= x <= 1.0 and 0.0 <= y <= 1.0):
                raise ValueError(f"placement coordinates out of range: {v!r}")
            return v
        raise ValueError(
            f"placement must be one of {list(_PRESET_POSITIONS)} or 'x%,y%', got {v!r}"
        )

    def resolved_position(self) -> tuple[float, float]:
        """Returns (x, y) as fractions of frame width/height, origin top-left."""
        if self.placement in _PRESET_POSITIONS:
            return _PRESET_POSITIONS[self.placement]
        x_str, y_str = self.placement.split(",", 1)
        return (_parse_percent(x_str), _parse_percent(y_str))


def _parse_percent(value: str) -> float:
    value = value.strip()
    if value.endswith("%"):
        return float(value[:-1]) / 100.0
    return float(value)


class SubtitleCue(BaseModel):
    timeline_start: float
    timeline_end: float
    text: str


def _shift_words_for_cut(cut, transcript: Transcript) -> list[Word]:
    offset = cut.timeline_start - cut.source_in
    shifted: list[Word] = []
    for w in transcript.words:
        if w.end <= cut.source_in or w.start >= cut.source_out:
            continue
        start = max(w.start, cut.source_in) + offset
        end = min(w.end, cut.source_out) + offset
        shifted.append(Word(start=start, end=end, text=w.text))
    return shifted


def group_words_into_cues(
    words: list[Word], max_gap_s: float = 0.6, max_words: int = 10
) -> list[SubtitleCue]:
    cues: list[SubtitleCue] = []
    group: list[Word] = []

    def flush() -> None:
        if group:
            cues.append(
                SubtitleCue(
                    timeline_start=group[0].start,
                    timeline_end=group[-1].end,
                    text=" ".join(w.text for w in group),
                )
            )

    for word in sorted(words, key=lambda w: w.start):
        if group and (word.start - group[-1].end > max_gap_s or len(group) >= max_words):
            flush()
            group = []
        group.append(word)
    flush()

    return cues


def remap_cues_to_timeline(
    edit_plan: EditPlan, transcripts: dict[Path, Transcript]
) -> list[SubtitleCue]:
    all_words: list[Word] = []
    for cut in edit_plan.cuts:
        transcript = transcripts.get(cut.source_path)
        if not transcript:
            continue
        all_words.extend(_shift_words_for_cut(cut, transcript))
    return group_words_into_cues(all_words)
