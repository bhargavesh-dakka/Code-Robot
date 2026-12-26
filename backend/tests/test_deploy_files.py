import re
import tomllib
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]


def test_dockerfile_installs_every_pinned_runtime_dependency():
    pyproject = tomllib.loads((ROOT / "backend" / "pyproject.toml").read_text(encoding="utf-8"))
    dockerfile = (ROOT / "Dockerfile").read_text(encoding="utf-8")
    for dependency in pyproject["project"]["dependencies"]:
        name, _, version = dependency.partition("==")
        assert version, f"{dependency} must be pinned"
        assert f'"{dependency}"' in dockerfile, f"Dockerfile is missing {dependency}"


def test_render_blueprint_is_free_docker_with_external_database():
    blueprint = yaml.safe_load((ROOT / "render.yaml").read_text(encoding="utf-8"))
    (service,) = blueprint["services"]
    assert service["type"] == "web" and service["runtime"] == "docker"
    assert service["plan"] == "free"
    assert service["healthCheckPath"] == "/api/health"
    env = {e["key"]: e for e in service["envVars"]}
    assert env["ARCADE_DATABASE_URL"]["sync"] is False  # secret: never committed
    assert "value" not in env["ARCADE_DATABASE_URL"]
    assert env["ARCADE_COOKIE_SECURE"]["value"] == "true"
    assert "databases" not in blueprint  # Render's free Postgres expires; Neon is used instead


def test_start_script_binds_the_api_to_loopback_only():
    script = (ROOT / "deploy" / "start.sh").read_text(encoding="utf-8")
    assert "--host 127.0.0.1 --port 8000" in script
    assert '--port "${PORT:-3000}"' in script


def test_no_database_credentials_are_committed():
    for name in ("Dockerfile", "render.yaml", "README.md"):
        text = (ROOT / name).read_text(encoding="utf-8")
        assert not re.search(r"postgres(ql)?(\+\w+)?://[^\s:/]+:[^\s@]{3,}@", text), name
