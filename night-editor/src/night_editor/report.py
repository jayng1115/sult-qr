"""Generates the morning summary you read before opening CapCut."""

from __future__ import annotations

from datetime import datetime
from pathlib import Path

from night_editor.assemble import EditPlan
from night_editor.ingest import Clip
from night_editor.select import HookSelection


def _fmt_time(seconds: float) -> str:
    m, s = divmod(seconds, 60)
    return f"{int(m):02d}:{s:05.2f}"


def build_report(
    clips: list[Clip],
    selection: HookSelection,
    edit_plan: EditPlan,
    draft_folder: Path,
) -> str:
    lines = [
        f"# Night Editor report — {datetime.now().strftime('%Y-%m-%d %H:%M')}",
        "",
        f"**CapCut draft:** `{draft_folder}`",
        f"**Total edit length:** {_fmt_time(edit_plan.total_duration)}",
        f"**Clips used:** {len(clips)}",
        "",
        "## Hook",
        f"- Clip: `{selection.hook.clip_path.name}` ({_fmt_time(selection.hook.start)}–{_fmt_time(selection.hook.end)})",
        f"- Method: {selection.hook.reason}",
        f"- Why: {selection.hook.explanation}",
        "",
        "## Cliffhanger",
        f"- Clip: `{selection.cliffhanger.clip_path.name}` ({_fmt_time(selection.cliffhanger.start)}–{_fmt_time(selection.cliffhanger.end)})",
        f"- Method: {selection.cliffhanger.reason}",
        f"- Why: {selection.cliffhanger.explanation}",
        "",
        "## Sequence used (filename order)",
    ]
    for clip in clips:
        flag = "" if clip.sequence_key is not None else "  ⚠ no sequence number found, placed by file date"
        lines.append(f"{clip.order + 1}. `{clip.path.name}`{flag}")

    lines.append("")
    lines.append("Open CapCut → the project above is already assembled. Finetune away.")

    return "\n".join(lines)


def write_report(
    clips: list[Clip],
    selection: HookSelection,
    edit_plan: EditPlan,
    draft_folder: Path,
    output_dir: Path,
) -> Path:
    output_dir.mkdir(parents=True, exist_ok=True)
    report_path = output_dir / f"report-{datetime.now().strftime('%Y-%m-%d_%H%M')}.md"
    report_path.write_text(build_report(clips, selection, edit_plan, draft_folder))
    return report_path
