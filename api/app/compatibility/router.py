"""Compatibility endpoints: which parts fit a build, and warnings for a build.

The rules themselves live in rules.py; this module loads parts and applies them.
"""

from collections.abc import Callable, Iterable
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.compatibility import rules
from app.compatibility.schemas import (
    BuildCheck,
    BuildWarning,
    CompatibleParts,
    NotCompatibleParts,
)
from app.db import DbSession
from app.parts.models import CatalogPart, FlyLine, Leader, LineWeight, Reel, Rod, Tippet

router = APIRouter(prefix="/compatibility", tags=["compatibility"])

# The build's parts, keyed by rules.check_build argument name
Selected = dict[str, CatalogPart | None]
Water = Literal["fresh", "salt"] | None


def _load[P: CatalogPart](db: Session, model: type[P], part_id: int | None) -> P | None:
    if part_id is None:
        return None
    part = db.get(model, part_id)
    if part is None:
        raise HTTPException(status_code=400, detail="Referenced part does not exist")
    return part


def _selected_parts(
    db: DbSession,
    rod_id: Annotated[int | None, Query(alias="rodId", gt=0)] = None,
    reel_id: Annotated[int | None, Query(alias="reelId", gt=0)] = None,
    fly_line_id: Annotated[int | None, Query(alias="flyLineId", gt=0)] = None,
    leader_id: Annotated[int | None, Query(alias="leaderId", gt=0)] = None,
    tippet_id: Annotated[int | None, Query(alias="tippetId", gt=0)] = None,
) -> Selected:
    return {
        "rod": _load(db, Rod, rod_id),
        "reel": _load(db, Reel, reel_id),
        "line": _load(db, FlyLine, fly_line_id),
        "leader": _load(db, Leader, leader_id),
        "tippet": _load(db, Tippet, tippet_id),
    }


SelectedParts = Annotated[Selected, Depends(_selected_parts)]


def _all[P: CatalogPart](db: Session, model: type[P]) -> list[P]:
    return list(db.scalars(select(model)))


def _ids(parts: Iterable[CatalogPart]) -> list[int]:
    return [part.id for part in parts]


def _fitting[P: CatalogPart](
    parts: list[P],
    slot: str,
    selected: Selected,
    water: Water,
    top_weight: Callable[[P], int] | None = None,
) -> list[P]:
    """The parts of one component that fit the rest of the build."""
    return [
        part
        for part in parts
        if rules.passes_filter(
            part.water, top_weight(part) if top_weight else None, water
        )
        and not rules.conflicts(slot, part, selected)
    ]


def _not_compatible(
    parts: list[CatalogPart],
    slot: str,
    selected: Selected,
    fitting: list[CatalogPart],
    offered: list[FlyLine] | None = None,
) -> list[int]:
    """IDs of one component's parts that don't fit the build.

    Empty until another part is selected, since there's nothing to compare to.
    `offered` holds parts recommended elsewhere, which are left out.
    """
    if all(part is None for other, part in selected.items() if other != slot):
        return []
    keep = set(_ids(fitting)) | set(_ids(offered or []))
    return [part.id for part in parts if part.id not in keep]


def _heavier_weight(db: Session, rod: Rod | None) -> LineWeight | None:
    """The line weight one above the rod's, where heavier lines are drawn from."""
    return None if rod is None else db.get(LineWeight, rod.line_weight + 1)


def _heavier_lines(
    lines: list[FlyLine], selected: Selected, weight: LineWeight | None, water: Water
) -> list[FlyLine]:
    """One-weight-up lines that suit a fast rod and the rest of the build."""
    rod = selected["rod"]
    if rod is None or weight is None:
        return []
    others = {slot: part for slot, part in selected.items() if slot != "rod"}
    return [
        line
        for line in lines
        if line.line_weight == weight.weight_class
        and rules.is_heavier_recommendation(line, rod, weight)
        and rules.passes_filter(line.water, line.line_weight, water)
        and not rules.check_build(rod=rod, line=line, heavier_line=True)
        and not rules.conflicts("line", line, others)
    ]


@router.get("/parts")
def get_compatible_parts(
    db: DbSession, selected: SelectedParts, water: Water = None
) -> CompatibleParts:
    rod = selected["rod"]
    leader = selected["leader"]
    all_reels, all_lines = _all(db, Reel), _all(db, FlyLine)
    all_leaders, all_tippets = _all(db, Leader), _all(db, Tippet)

    rods = _fitting(_all(db, Rod), "rod", selected, water, lambda r: r.line_weight)
    reels = _fitting(all_reels, "reel", selected, water, lambda r: r.max_line_weight)
    lines = _fitting(all_lines, "line", selected, water, lambda ln: ln.line_weight)
    leaders = _fitting(all_leaders, "leader", selected, water)
    tippets = _fitting(all_tippets, "tippet", selected, water)
    heavier = _heavier_lines(all_lines, selected, _heavier_weight(db, rod), water)

    recommended = []
    if rod is not None:
        grains_max = dict(
            db.execute(select(LineWeight.weight_class, LineWeight.grains_max)).all()
        )
        recommended = [
            line.id
            for line in lines
            if rules.is_recommended(line, rod, grains_max[line.line_weight])
        ]

    # A light rod highlights every tippet; a heavy rod drops light tippets. A
    # selected leader wins over both: tippets that don't suit it are misfits,
    # the same rule /check warns about.
    if rod is not None and rules.highlights_every_tippet(rod):
        tippets = all_tippets
    elif rod is not None:
        tippets = [t for t in tippets if not rules.is_light_tippet_for_rod(t, rod)]
    tippet_misfits: list[int] = []
    if leader is not None:
        tippets = [t for t in tippets if rules.tippet_suits_leader(t, leader)]
        tippet_misfits = [
            t.id for t in all_tippets if not rules.tippet_suits_leader(t, leader)
        ]

    return CompatibleParts(
        rod=_ids(rods),
        reel=_ids(reels),
        line=_ids(lines),
        leader=_ids(leaders),
        tippet=_ids(tippets),
        recommended_line=recommended,
        heavier_line=_ids(heavier),
        not_compatible=NotCompatibleParts(
            rod=[],  # rods start the build
            reel=_not_compatible(all_reels, "reel", selected, reels),
            line=_not_compatible(all_lines, "line", selected, lines, heavier),
            leader=_not_compatible(all_leaders, "leader", selected, leaders),
            tippet=tippet_misfits,
        ),
    )


@router.get("/check")
def check_compatibility(db: DbSession, selected: SelectedParts) -> BuildCheck:
    rod, line = selected["rod"], selected["line"]
    weight = _heavier_weight(db, rod)
    heavier_line = (
        line is not None
        and weight is not None
        and rules.is_heavier_recommendation(line, rod, weight)
    )
    return BuildCheck(
        warnings=[
            BuildWarning(code=issue.code, message=issue.message)
            for issue in rules.check_build(**selected, heavier_line=heavier_line)
        ]
    )
