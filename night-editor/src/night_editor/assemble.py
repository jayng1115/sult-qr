"""Builds the ordered edit plan: hook, then the full sequence, then cliffhanger.

The hook and cliffhanger segments are short excerpts placed as bookends around
the complete chronological sequence (which already contains their source
clips in full). This "teaser cold-open, full story, echoed close" shape is a
standard short-form pattern and is why the hook/cliffhanger clips still
appear again in the body.
"""

from __future__ import annotations

from pathlib import Path
from typing import Literal

from pydantic import BaseModel

from night_editor.ingest import Clip
from night_editor.select import HookSelection, SelectedSegment


class Cut(BaseModel):
    role: Literal["hook", "body", "cliffhanger"]
    source_path: Path
    source_in: float
    source_out: float
    timeline_start: float
    timeline_end: float

    @property
    def source_duration(self) -> float:
        return self.source_out - self.source_in

    @property
    def timeline_duration(self) -> float:
        return self.timeline_end - self.timeline_start


class EditPlan(BaseModel):
    cuts: list[Cut]
    hook: SelectedSegment
    cliffhanger: SelectedSegment

    @property
    def total_duration(self) -> float:
        return self.cuts[-1].timeline_end if self.cuts else 0.0


def assemble_edit_plan(clips: list[Clip], selection: HookSelection) -> EditPlan:
    for clip in clips:
        if clip.probe is None:
            raise ValueError(
                f"Clip {clip.path.name} has not been probed; run probe_all() first."
            )

    cuts: list[Cut] = []
    t = 0.0

    def add_cut(role: Literal["hook", "body", "cliffhanger"], path: Path, in_: float, out: float) -> None:
        nonlocal t
        duration = out - in_
        cuts.append(
            Cut(
                role=role,
                source_path=path,
                source_in=in_,
                source_out=out,
                timeline_start=t,
                timeline_end=t + duration,
            )
        )
        t += duration

    add_cut("hook", selection.hook.clip_path, selection.hook.start, selection.hook.end)
    for clip in clips:
        assert clip.probe is not None
        add_cut("body", clip.path, 0.0, clip.probe.duration_s)
    add_cut(
        "cliffhanger",
        selection.cliffhanger.clip_path,
        selection.cliffhanger.start,
        selection.cliffhanger.end,
    )

    return EditPlan(cuts=cuts, hook=selection.hook, cliffhanger=selection.cliffhanger)
