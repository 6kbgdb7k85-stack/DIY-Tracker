from sqlalchemy import create_engine, inspect

from tests.migration_support import load_revision, run_revision


def test_initial_revision_creates_and_drops_core_tables():
    revision = load_revision("f9a08e81ae57_init.py")
    engine = create_engine("sqlite://")

    with engine.begin() as connection:
        run_revision(connection, revision)

        inspector = inspect(connection)
        assert {"users", "projects", "tasks", "parts"} <= set(
            inspector.get_table_names()
        )
        assert "username" in {
            column["name"] for column in inspector.get_columns("users")
        }
        assert "part_type" in {
            column["name"] for column in inspector.get_columns("parts")
        }

        run_revision(connection, revision, "downgrade")
        assert not {"users", "projects", "tasks", "parts"} & set(
            inspect(connection).get_table_names()
        )

    engine.dispose()
