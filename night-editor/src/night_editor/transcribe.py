"""Speech-to-text via faster-whisper, cached to disk so reruns are cheap."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from pydantic import BaseModel

from night_editor.config import TranscriptionConfig


class Word(BaseModel):
    start: float
    end: float
    text: str


class Transcript(BaseModel):
    clip_path: Path
    words: list[Word]

    @property
    def full_text(self) -> str:
        return " ".join(w.text for w in self.words).strip()


def _fingerprint(path: Path) -> str:
    """Fast fingerprint (name + size + mtime), not a full content hash.

    Full-file hashing would mean reading every raw video on each run just to
    check the cache; this is enough to detect a changed/replaced file.
    """
    stat = path.stat()
    raw = f"{path.name}:{stat.st_size}:{int(stat.st_mtime)}"
    return hashlib.sha256(raw.encode()).hexdigest()[:16]


def _cache_path(cache_dir: Path, path: Path) -> Path:
    return cache_dir / f"{_fingerprint(path)}.transcript.json"


def transcribe_clip(path: Path, cfg: TranscriptionConfig, cache_dir: Path) -> Transcript:
    cache_file = _cache_path(cache_dir, path)
    if cache_file.exists():
        return Transcript.model_validate_json(cache_file.read_text())

    try:
        from faster_whisper import WhisperModel
    except ImportError as exc:
        raise RuntimeError(
            "faster-whisper is not installed. Install with "
            "`pip install night-editor[transcribe]`, or set "
            "transcription.enabled = false in config.toml."
        ) from exc

    model = WhisperModel(cfg.model_size, device=cfg.device, compute_type="auto")
    segments, _info = model.transcribe(str(path), word_timestamps=True)

    words: list[Word] = []
    for segment in segments:
        for word in segment.words or []:
            words.append(Word(start=word.start, end=word.end, text=word.word.strip()))

    transcript = Transcript(clip_path=path, words=words)
    cache_dir.mkdir(parents=True, exist_ok=True)
    cache_file.write_text(transcript.model_dump_json(indent=2))
    return transcript


def transcribe_all(
    paths: list[Path], cfg: TranscriptionConfig, cache_dir: Path
) -> dict[Path, Transcript]:
    return {path: transcribe_clip(path, cfg, cache_dir) for path in paths}
