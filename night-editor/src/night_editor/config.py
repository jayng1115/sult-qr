"""Loads config.toml + .env into typed settings."""

from __future__ import annotations

import os
import tomllib
from pathlib import Path

from pydantic import BaseModel, Field
from dotenv import load_dotenv


class PathsConfig(BaseModel):
    input_dir: Path
    capcut_drafts_dir: Path
    work_dir: Path


class FilenameSequenceConfig(BaseModel):
    patterns: list[str] = Field(default_factory=lambda: [r"^(\d+)[_\-]", r"(\d+)$"])
    video_extensions: list[str] = Field(
        default_factory=lambda: [".mp4", ".mov", ".mkv", ".m4v"]
    )


class TranscriptionConfig(BaseModel):
    enabled: bool = True
    model_size: str = "medium"
    device: str = "auto"


class HookSelectionConfig(BaseModel):
    mode: str = "ai"  # "ai" | "heuristic"
    model: str = "claude-sonnet-5"


class SubtitleDefaultsConfig(BaseModel):
    font_size: int = 48
    placement: str = "bottom-center"
    font_color: str = "#FFFFFF"
    font_family: str = "Poppins"


class Settings(BaseModel):
    paths: PathsConfig
    filename_sequence: FilenameSequenceConfig = Field(default_factory=FilenameSequenceConfig)
    transcription: TranscriptionConfig = Field(default_factory=TranscriptionConfig)
    hook_selection: HookSelectionConfig = Field(default_factory=HookSelectionConfig)
    subtitles: SubtitleDefaultsConfig = Field(default_factory=SubtitleDefaultsConfig)
    anthropic_api_key: str | None = None

    @property
    def cache_dir(self) -> Path:
        return self.paths.work_dir / "cache"

    @property
    def output_dir(self) -> Path:
        return self.paths.work_dir / "out"


def load_settings(config_path: Path, env_path: Path | None = None) -> Settings:
    load_dotenv(env_path or config_path.parent / ".env")

    with config_path.open("rb") as f:
        raw = tomllib.load(f)

    settings = Settings.model_validate(raw)
    settings.anthropic_api_key = os.environ.get("ANTHROPIC_API_KEY") or None

    settings.cache_dir.mkdir(parents=True, exist_ok=True)
    settings.output_dir.mkdir(parents=True, exist_ok=True)

    return settings
