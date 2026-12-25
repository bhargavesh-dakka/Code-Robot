from collections.abc import Callable, Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

FIXTURES = Path(__file__).parent / "fixtures"


@pytest.fixture
def make_client() -> Iterator[Callable[..., TestClient]]:
    """Factory for clients on an in-memory DB; all are closed (engine disposed) at teardown."""
    opened: list[TestClient] = []

    def factory(content: str = "content_game") -> TestClient:
        settings = Settings(content_dir=FIXTURES / content, database_url="sqlite://")
        client = TestClient(create_app(settings))
        client.__enter__()
        opened.append(client)
        return client

    yield factory
    for client in opened:
        client.__exit__(None, None, None)


@pytest.fixture
def client(make_client) -> TestClient:
    return make_client()
