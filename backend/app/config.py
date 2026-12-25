from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = REPO_ROOT / "backend"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="ARCADE_")

    content_dir: Path = REPO_ROOT / "content"
    database_url: str = f"sqlite:///{(BACKEND_DIR / 'arcade.db').as_posix()}"
    cookie_secure: bool = False
