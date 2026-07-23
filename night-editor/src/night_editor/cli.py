"""night-editor CLI: run the full overnight pipeline end to end."""

from __future__ import annotations

from datetime import date
from pathlib import Path
from typing import Optional

import typer

from night_editor.assemble import assemble_edit_plan
from night_editor.config import load_settings
from night_editor.ingest import discover_clips, probe_all
from night_editor.report import write_report
from night_editor.select import select_hook_and_cliffhanger
from night_editor.subtitles import SubtitleStyle, remap_cues_to_timeline
from night_editor.transcribe import transcribe_all
from night_editor.capcut_draft import write_draft

app = typer.Typer(help="Overnight agentic video editor that hands off to CapCut.")


@app.command()
def run(
    config: Path = typer.Option(Path("config.toml"), help="Path to config.toml"),
    input_dir: Optional[Path] = typer.Option(None, "--input", help="Override paths.input_dir"),
    project_name: Optional[str] = typer.Option(None, help="CapCut draft/project name"),
    font_size: Optional[int] = typer.Option(None, help="Subtitle font size override"),
    placement: Optional[str] = typer.Option(
        None, help="Subtitle placement override: bottom-center | top-center | middle-center | 'x%,y%'"
    ),
    font_color: Optional[str] = typer.Option(None, help="Subtitle color override, hex e.g. #FFFFFF"),
    font_family: Optional[str] = typer.Option(None, help="Subtitle font family override"),
    dry_run: bool = typer.Option(
        False, help="Write the draft to the work dir instead of CapCut's real drafts folder."
    ),
    skip_transcription: bool = typer.Option(False, help="Skip Whisper transcription for this run"),
) -> None:
    settings = load_settings(config)

    source_dir = input_dir or settings.paths.input_dir
    clips = discover_clips(source_dir, settings.filename_sequence)
    if not clips:
        typer.secho(f"No video files found in {source_dir}", fg=typer.colors.RED)
        raise typer.Exit(code=1)

    typer.echo(f"Found {len(clips)} clip(s). Probing...")
    clips = probe_all(clips)

    transcripts = {}
    if settings.transcription.enabled and not skip_transcription:
        typer.echo("Transcribing...")
        transcripts = transcribe_all([c.path for c in clips], settings.transcription, settings.cache_dir)

    style = SubtitleStyle(
        font_size=font_size or settings.subtitles.font_size,
        placement=placement or settings.subtitles.placement,
        font_color=font_color or settings.subtitles.font_color,
        font_family=font_family or settings.subtitles.font_family,
    )

    typer.echo("Selecting hook and cliffhanger...")
    selection = select_hook_and_cliffhanger(
        clips, transcripts, settings.hook_selection, settings.anthropic_api_key
    )

    edit_plan = assemble_edit_plan(clips, selection)
    cues = remap_cues_to_timeline(edit_plan, transcripts)

    name = project_name or f"night-edit-{date.today().isoformat()}"
    drafts_dir = (settings.output_dir / "dry-run-drafts") if dry_run else settings.paths.capcut_drafts_dir

    typer.echo(f"Writing CapCut draft '{name}'...")
    draft_folder = write_draft(edit_plan, cues, style, drafts_dir, name)

    report_path = write_report(clips, selection, edit_plan, draft_folder, settings.output_dir)

    typer.secho(f"Done. Draft: {draft_folder}", fg=typer.colors.GREEN)
    typer.echo(f"Report: {report_path}")


if __name__ == "__main__":
    app()
