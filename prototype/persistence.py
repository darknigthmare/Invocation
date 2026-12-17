"""Atomic local snapshot replacement for the experimental world."""
import os
import tempfile
from pathlib import Path
from world import World

def save(world,path):
    path=Path(path)
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(dir=path.parent,prefix=".snapshot-")
    try:
        with os.fdopen(fd,"w",encoding="utf-8") as f:
            f.write(world.dump())
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)

def load(path):
    return World.load(Path(path).read_text(encoding="utf-8"))
