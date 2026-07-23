"""Picks the hook (opening) and cliffhanger (ending) segments for the edit.

Two strategies:
- "ai": send per-clip transcripts to Claude, get back a structured choice.
- "heuristic": no API calls. Scores clips by spoken-word density where
  transcripts exist (talking-head clips); silent clips (B-roll, animated
  characters with no dialogue) fall back to sequence position, since there is
  no reliable free signal for "best shot" on video content the pipeline can't
  probe without ffmpeg's motion/scene tools installed.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Literal

from pydantic import BaseModel

from night_editor.config import HookSelectionConfig
from night_editor.ingest import Clip
from night_editor.transcribe import Transcript

Reason = Literal["ai", "heuristic-speech", "heuristic-fallback"]


class SelectedSegment(BaseModel):
    clip_path: Path
    start: float
    end: float
    reason: Reason
    explanation: str


class HookSelection(BaseModel):
    hook: SelectedSegment
    cliffhanger: SelectedSegment


_HOOK_TOOL = {
    "name": "select_hook_and_cliffhanger",
    "description": "Choose the opening hook segment and closing cliffhanger segment for a short-form edit.",
    "input_schema": {
        "type": "object",
        "properties": {
            "hook": {
                "type": "object",
                "properties": {
                    "clip_path": {"type": "string"},
                    "start": {"type": "number"},
                    "end": {"type": "number"},
                    "explanation": {"type": "string"},
                },
                "required": ["clip_path", "start", "end", "explanation"],
            },
            "cliffhanger": {
                "type": "object",
                "properties": {
                    "clip_path": {"type": "string"},
                    "start": {"type": "number"},
                    "end": {"type": "number"},
                    "explanation": {"type": "string"},
                },
                "required": ["clip_path", "start", "end", "explanation"],
            },
        },
        "required": ["hook", "cliffhanger"],
    },
}


def _word_density_windows(
    transcript: Transcript, window_s: float = 4.0
) -> list[tuple[float, float, int]]:
    """Sliding windows over the transcript's words, scored by word count."""
    if not transcript.words:
        return []
    end_time = transcript.words[-1].end
    windows: list[tuple[float, float, int]] = []
    step = window_s / 2
    t = 0.0
    while t < end_time:
        window_end = t + window_s
        count = sum(1 for w in transcript.words if t <= w.start < window_end)
        windows.append((t, min(window_end, end_time), count))
        t += step
    return windows


def heuristic_select(
    clips: list[Clip], transcripts: dict[Path, Transcript]
) -> HookSelection:
    if not clips:
        raise ValueError("No clips to select from")

    scored: list[tuple[Clip, float, float, int]] = []
    for clip in clips:
        transcript = transcripts.get(clip.path)
        windows = _word_density_windows(transcript) if transcript else []
        if windows:
            start, end, score = max(windows, key=lambda w: w[2])
            scored.append((clip, start, end, score))

    if scored:
        best = max(scored, key=lambda item: item[3])
        hook = SelectedSegment(
            clip_path=best[0].path,
            start=best[1],
            end=best[2],
            reason="heuristic-speech",
            explanation="Highest spoken-word density segment across all clips.",
        )
    else:
        first = clips[0]
        duration = first.probe.duration_s if first.probe else 3.0
        hook = SelectedSegment(
            clip_path=first.path,
            start=0.0,
            end=min(3.0, duration),
            reason="heuristic-fallback",
            explanation="No speech detected in any clip; defaulted to the opening seconds of the first clip in sequence.",
        )

    tail_clips = clips[-3:]
    tail_scored = [s for s in scored if s[0] in tail_clips]
    if tail_scored:
        best = max(tail_scored, key=lambda item: item[3])
        cliffhanger = SelectedSegment(
            clip_path=best[0].path,
            start=best[1],
            end=best[2],
            reason="heuristic-speech",
            explanation="Highest spoken-word density segment among the final clips in sequence.",
        )
    else:
        last = clips[-1]
        duration = last.probe.duration_s if last.probe else 3.0
        start = max(0.0, duration - 3.0)
        cliffhanger = SelectedSegment(
            clip_path=last.path,
            start=start,
            end=duration,
            reason="heuristic-fallback",
            explanation="No speech detected near the end; defaulted to the closing seconds of the last clip in sequence.",
        )

    return HookSelection(hook=hook, cliffhanger=cliffhanger)


def _build_ai_prompt(clips: list[Clip], transcripts: dict[Path, Transcript]) -> str:
    lines = [
        "You are editing raw footage into a short-form video. Below are the clips in "
        "their filming/filename order, with transcripts where speech was detected "
        "(clips with no transcript are silent B-roll or animation).",
        "",
        "Pick ONE segment to open the video as a scroll-stopping HOOK (any clip, "
        "any timestamp) and ONE segment to close the video as a CLIFFHANGER that "
        "leaves the viewer wanting more (prefer a clip near the end of the sequence).",
        "",
    ]
    for clip in clips:
        transcript = transcripts.get(clip.path)
        lines.append(f"--- Clip: {clip.path.name} (sequence position {clip.order}) ---")
        if transcript and transcript.words:
            for w in transcript.words:
                lines.append(f"[{w.start:.1f}-{w.end:.1f}] {w.text}")
        else:
            lines.append("(no speech / silent clip)")
        lines.append("")
    return "\n".join(lines)


def ai_select(
    clips: list[Clip],
    transcripts: dict[Path, Transcript],
    api_key: str,
    model: str,
) -> HookSelection:
    from anthropic import Anthropic

    client = Anthropic(api_key=api_key)
    prompt = _build_ai_prompt(clips, transcripts)

    response = client.messages.create(
        model=model,
        max_tokens=1024,
        tools=[_HOOK_TOOL],
        tool_choice={"type": "tool", "name": "select_hook_and_cliffhanger"},
        messages=[{"role": "user", "content": prompt}],
    )

    tool_use = next(b for b in response.content if b.type == "tool_use")
    payload = tool_use.input

    valid_paths = {clip.path.name: clip.path for clip in clips}

    def to_segment(data: dict) -> SelectedSegment:
        name = Path(data["clip_path"]).name
        if name not in valid_paths:
            raise ValueError(f"Model chose an unknown clip: {data['clip_path']}")
        return SelectedSegment(
            clip_path=valid_paths[name],
            start=float(data["start"]),
            end=float(data["end"]),
            reason="ai",
            explanation=data["explanation"],
        )

    return HookSelection(
        hook=to_segment(payload["hook"]),
        cliffhanger=to_segment(payload["cliffhanger"]),
    )


def select_hook_and_cliffhanger(
    clips: list[Clip],
    transcripts: dict[Path, Transcript],
    cfg: HookSelectionConfig,
    api_key: str | None,
) -> HookSelection:
    if cfg.mode == "ai" and api_key:
        try:
            return ai_select(clips, transcripts, api_key, cfg.model)
        except Exception as exc:
            # Any API/parse failure degrades to heuristic rather than blocking
            # an overnight run.
            print(f"[night-editor] AI hook selection failed ({exc}); using heuristic.", file=sys.stderr)
            return heuristic_select(clips, transcripts)
    return heuristic_select(clips, transcripts)
