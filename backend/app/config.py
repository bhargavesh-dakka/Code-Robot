from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="ARCADE_")

    content_dir: Path = Path("content")
    database_url: str = "sqlite:///./arcade.db"
    cookie_secure: bool = False
