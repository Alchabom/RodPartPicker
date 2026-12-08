"""Saved builds; every route acts only on the signed-in user's builds."""

from typing import Annotated

from fastapi import APIRouter, Path
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.deps import CurrentUserId
from app.builds.models import Build
from app.builds.ownership import get_owned_build
from app.builds.schemas import BuildIn, BuildListItem, BuildOut
from app.db import FOREIGN_KEY_VIOLATION, DbSession, commit_or_raise
from app.published.models import PublishedBuild

BuildId = Annotated[int, Path(gt=0)]
router = APIRouter(prefix="/builds", tags=["builds"])


def _commit(db: Session) -> None:
    commit_or_raise(
        db, {FOREIGN_KEY_VIOLATION: (400, "Referenced part does not exist")}
    )


@router.get("")
def list_builds(db: DbSession, user_id: CurrentUserId) -> list[BuildListItem]:
    stmt = (
        select(Build, PublishedBuild.id)
        .outerjoin(PublishedBuild, PublishedBuild.source_build_id == Build.id)
        .where(Build.user_id == user_id)
        .order_by(Build.updated_at.desc(), Build.id.desc())
    )
    return [
        BuildListItem.model_validate(build).model_copy(update={"published_id": pid})
        for build, pid in db.execute(stmt)
    ]


@router.get("/{build_id}")
def get_build(build_id: BuildId, db: DbSession, user_id: CurrentUserId) -> BuildOut:
    return get_owned_build(db, build_id, user_id)


@router.post("", status_code=201)
def create_build(build: BuildIn, db: DbSession, user_id: CurrentUserId) -> BuildOut:
    new_build = Build(user_id=user_id, **build.model_dump())
    db.add(new_build)
    _commit(db)
    db.refresh(new_build)
    return new_build


@router.put("/{build_id}", status_code=204)
def update_build(
    build_id: BuildId, build: BuildIn, db: DbSession, user_id: CurrentUserId
) -> None:
    existing = get_owned_build(db, build_id, user_id)
    for column, value in build.model_dump().items():
        setattr(existing, column, value)
    _commit(db)


@router.delete("/{build_id}", status_code=204)
def delete_build(build_id: BuildId, db: DbSession, user_id: CurrentUserId) -> None:
    db.delete(get_owned_build(db, build_id, user_id))
    _commit(db)
