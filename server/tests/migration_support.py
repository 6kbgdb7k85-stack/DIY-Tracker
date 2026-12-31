import importlib.util
from pathlib import Path

from alembic.migration import MigrationContext
from alembic.operations import Operations


MIGRATIONS_DIR = (
    Path(__file__).resolve().parents[1] / "migrations" / "versions"
)


def load_revision(filename):
    path = MIGRATIONS_DIR / filename
    spec = importlib.util.spec_from_file_location(f"revision_{path.stem}", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def run_revision(connection, revision, direction="upgrade"):
    revision.op = Operations(MigrationContext.configure(connection))
    getattr(revision, direction)()


def upgrade_revisions(connection, *filenames):
    for filename in filenames:
        run_revision(connection, load_revision(filename))
