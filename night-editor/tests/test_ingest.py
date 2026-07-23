import os
import time
from pathlib import Path

from night_editor.config import FilenameSequenceConfig
from night_editor.ingest import discover_clips


def _touch(path: Path, mtime_offset: float = 0.0) -> None:
    path.write_bytes(b"fake")
    if mtime_offset:
        t = time.time() + mtime_offset
        os.utime(path, (t, t))


def test_numeric_prefix_sequencing(tmp_path: Path) -> None:
    _touch(tmp_path / "02_scene.mp4")
    _touch(tmp_path / "01_intro.mp4")
    _touch(tmp_path / "10_outro.mp4")

    clips = discover_clips(tmp_path, FilenameSequenceConfig())

    assert [c.path.name for c in clips] == ["01_intro.mp4", "02_scene.mp4", "10_outro.mp4"]
    assert [c.order for c in clips] == [0, 1, 2]
    assert all(c.sequence_key is not None for c in clips)


def test_numeric_suffix_sequencing(tmp_path: Path) -> None:
    _touch(tmp_path / "sceneB2.mp4")
    _touch(tmp_path / "sceneA1.mp4")

    clips = discover_clips(tmp_path, FilenameSequenceConfig())

    assert [c.path.name for c in clips] == ["sceneA1.mp4", "sceneB2.mp4"]


def test_unmatched_files_fall_back_to_mtime(tmp_path: Path) -> None:
    _touch(tmp_path / "01_intro.mp4")
    _touch(tmp_path / "random_older.mp4", mtime_offset=-100)
    _touch(tmp_path / "random_newer.mp4", mtime_offset=-10)

    clips = discover_clips(tmp_path, FilenameSequenceConfig())

    names = [c.path.name for c in clips]
    assert names[0] == "01_intro.mp4"
    assert names[1:] == ["random_older.mp4", "random_newer.mp4"]
    assert clips[1].sequence_key is None
    assert clips[2].sequence_key is None


def test_non_video_extensions_ignored(tmp_path: Path) -> None:
    _touch(tmp_path / "01_intro.mp4")
    _touch(tmp_path / "notes.txt")
    _touch(tmp_path / "thumbnail.jpg")

    clips = discover_clips(tmp_path, FilenameSequenceConfig())

    assert [c.path.name for c in clips] == ["01_intro.mp4"]


def test_custom_patterns(tmp_path: Path) -> None:
    _touch(tmp_path / "clip_3.mov")
    _touch(tmp_path / "clip-1.mov")

    cfg = FilenameSequenceConfig(patterns=[r"clip[_\-]?(\d+)"], video_extensions=[".mov"])
    clips = discover_clips(tmp_path, cfg)

    assert [c.path.name for c in clips] == ["clip-1.mov", "clip_3.mov"]
