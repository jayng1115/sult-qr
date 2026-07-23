# night-editor

Overnight agentic video editor. Runs locally on your PC while you sleep:
finds your raw footage, orders it by filename, transcribes speech, picks a
hook (opener) and cliffhanger (closer), and writes a **CapCut draft** so the
project is already assembled — with styled subtitles — the moment you open
CapCut in the morning.

## Reality check before you install

- **This must run on the machine that has CapCut and your footage.** It
  cannot run in the cloud.
- **CapCut has no official editing API.** This tool writes CapCut's own
  project files (`draft_content.json`, `draft_meta_info.json`) directly,
  based on reverse-engineered, community-documented schema — not an official
  spec. It has **not yet been validated against a real CapCut install**.
  **Do the smoke test below before scheduling anything overnight.**
- Drafts reference your footage by absolute path. Don't move/rename raw
  files after a draft is generated for them.

## Install (Windows)

```powershell
cd night-editor
py -m venv .venv
.venv\Scripts\pip install -e ".[transcribe,ai,dev]"
copy config.example.toml config.toml
copy .env.example .env
```

Edit `config.toml`:
- `paths.input_dir` — where you drop raw footage before bed.
- `paths.capcut_drafts_dir` — your CapCut projects folder. Default for
  CapCut International on Windows:
  `%LOCALAPPDATA%\CapCut\User Data\Projects\com.lveditor.draft`
  (run `echo %LOCALAPPDATA%` to confirm yours).
- `filename_sequence.patterns` — regexes for how you name your clips
  (`01_intro.mp4`, `sceneA1.mp4`, etc). Files that don't match any pattern
  are still included, ordered by file date, and flagged in the morning
  report.

If `hook_selection.mode = "ai"` in config.toml, put your Anthropic API key in
`.env`. Without a key, or with `mode = "heuristic"`, hook/cliffhanger
selection runs on local heuristics only (no API calls).

## Smoke test — do this first

Draft schema is the one part of this tool that can't be verified without a
real CapCut install. Before scheduling anything:

Point `--input` at a folder with 2-3 short real clips (not your full footage
library yet):

```powershell
.venv\Scripts\night-editor --dry-run --input C:\path\to\a-few-test-clips --project-name smoke-test
```

This writes the draft under your `work_dir` instead of CapCut's real folder.
Copy `smoke-test/` into your actual `capcut_drafts_dir`, open CapCut, and
check the project appears and loads. If it doesn't open cleanly, the schema
in `src/night_editor/capcut_draft.py` (`build_draft_content` /
`build_draft_meta_info`) needs adjusting for your CapCut version — everything
else in the pipeline (sequencing, transcription, hook selection, subtitle
timing) is independent of that file.

## Running for real

```powershell
.venv\Scripts\night-editor --config config.toml --font-size 56 --placement bottom-center --font-color "#FFFFFF" --font-family Poppins
```

Style flags (`--font-size`, `--placement`, `--font-color`, `--font-family`)
override the defaults in `config.toml` for that run — pass whatever you want
that night. `--placement` accepts `bottom-center` / `top-center` /
`middle-center`, or custom coordinates like `"50%,80%"`.

Each run writes:
- A new CapCut draft in `capcut_drafts_dir`, ready to open and finetune.
- A morning report in `work_dir/out/report-<date>.md`: which clips were
  used, why the hook/cliffhanger were chosen, and anything that needed a
  fallback (e.g. a file with no recognizable sequence number).

## Scheduling it overnight

- **Windows:** Task Scheduler → Action → Import Task → `scheduler/windows-task.xml`.
  Edit the placeholder paths and trigger time first.
- **macOS:** copy `scheduler/com.night-editor.plist` to `~/Library/LaunchAgents/`,
  edit the placeholder paths, then `launchctl load` it.

## How hook/cliffhanger selection works

- **Talking clips:** transcribed with Whisper; either Claude reads the
  transcripts and picks the strongest opening/closing lines (`mode = "ai"`),
  or a local heuristic picks the highest spoken-word-density segment
  (`mode = "heuristic"`, or automatic fallback if no API key / API failure).
- **Silent clips (B-roll, animation with no dialogue):** no transcript to
  work from, so selection falls back to sequence position — hook defaults to
  the opening seconds of the first clip, cliffhanger to the closing seconds
  of the last clip. The morning report always states which method was used
  and why, so you know how much to trust/re-check that choice.

## Development

```bash
pip install -e ".[dev]"
pytest
```

Tests cover filename sequencing, edit-plan assembly, subtitle-style
validation, subtitle-cue time remapping, and the CapCut draft JSON
structure — all without needing ffmpeg, Whisper, an API key, or CapCut
installed. They do **not** prove a draft opens in real CapCut; only the
smoke test above does that.
