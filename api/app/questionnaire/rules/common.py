"""Types and helpers every place's pick rules share."""

from dataclasses import dataclass
from typing import Literal

Level = Literal["low", "medium", "high"]
Component = Literal["rod", "reel", "line", "leader", "tippet"]


@dataclass(frozen=True)
class Pick:
    component: Component
    key: dict  # natural key: brand plus the columns that identify the row
    reason: str


HEAVIER_LINE_NOTE = (
    "Fast rods like this one often cast even better with a slightly heavier line. "
    "To try one, look at the recommended heavier lines in the Line section."
)


# Shared by both places' rod and reel reasons
LEARNING_ACTION_NOTE = (
    "Since you're just starting out, its medium action bends deep, so you can "
    "feel the rod load while you learn to cast."
)
LITESPEED_REASON = (
    "A premium, featherweight reel with a sealed drag that keeps out grit and water."
)


def join(*sentences: str | None) -> str:
    """Join the non-empty sentences with spaces."""
    return " ".join(s for s in sentences if s)
