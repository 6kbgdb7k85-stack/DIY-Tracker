import json
import os
import subprocess
import sys
from pathlib import Path


SERVER_ROOT = Path(__file__).resolve().parents[1]


def run_config_with_environment(environment):
    script = """
import json
from config import FRONTEND_URL, app
print(json.dumps({
    "database_uri": app.config["SQLALCHEMY_DATABASE_URI"],
    "jwt_secret": app.config["JWT_SECRET_KEY"],
    "frontend_url": FRONTEND_URL,
}))
"""
    result = subprocess.run(
        [sys.executable, "-c", script],
        cwd=SERVER_ROOT,
        env=environment,
        capture_output=True,
        check=True,
        text=True,
    )
    return json.loads(result.stdout)


def test_config_normalizes_postgres_url_and_reads_environment_settings():
    environment = os.environ.copy()
    environment.update(
        DATABASE_URL="postgres://test-user:test-pass@db.example/test_db",
        JWT_SECRET_KEY="test-jwt-secret",
        FRONTEND_URL="https://frontend.example",
    )

    settings = run_config_with_environment(environment)

    assert settings == {
        "database_uri": "postgresql://test-user:test-pass@db.example/test_db",
        "jwt_secret": "test-jwt-secret",
        "frontend_url": "https://frontend.example",
    }


def test_config_uses_local_defaults_without_environment_overrides():
    environment = os.environ.copy()
    for key in ("DATABASE_URL", "JWT_SECRET_KEY", "FRONTEND_URL"):
        environment.pop(key, None)

    settings = run_config_with_environment(environment)

    assert settings == {
        "database_uri": "sqlite:///local_development.db",
        "jwt_secret": "dev-key",
        "frontend_url": "http://localhost:5173",
    }
