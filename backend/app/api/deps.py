from collections.abc import Iterator

from fastapi import Depends, HTTPException, Request, Response

from app.content.models import Catalog
from app.db.models import Player
from app.db.store import Store
from app.game.rules import unlocked_concepts

COOKIE_NAME = "player_id"
COOKIE_MAX_AGE = 365 * 24 * 3600


def get_catalog(request: Request) -> Catalog:
    return request.app.state.catalog


def get_store(request: Request) -> Iterator[Store]:
    with request.app.state.session_factory() as session:
        yield Store(session)


def require_unlocked(catalog: Catalog, store: Store, player: Player, concept_id: str) -> None:
    if concept_id not in unlocked_concepts(catalog, store.completed_concepts(player.id)):
        raise HTTPException(403, "prerequisites not completed")


def current_player(
    request: Request, response: Response, store: Store = Depends(get_store)
) -> Player:
    """Resolve the cookie to a player; missing/unknown/tampered values get a fresh one."""
    cookie = request.cookies.get(COOKIE_NAME)
    player = store.get_or_create_player(cookie)
    if player.id != cookie:
        response.set_cookie(
            COOKIE_NAME,
            player.id,
            max_age=COOKIE_MAX_AGE,
            httponly=True,
            samesite="lax",
            secure=request.app.state.settings.cookie_secure,
            path="/",
        )
    return player
