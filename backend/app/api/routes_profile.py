from dataclasses import asdict

from fastapi import APIRouter, Depends

from app.api.deps import current_player, get_store
from app.db.models import Player
from app.db.store import Store

router = APIRouter(prefix="/api")


@router.get("/profile")
def get_profile(
    player: Player = Depends(current_player), store: Store = Depends(get_store)
) -> dict[str, object]:
    return asdict(store.profile(player.id))
