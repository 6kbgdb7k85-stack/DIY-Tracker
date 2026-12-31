from sqlalchemy import create_engine, inspect

from tests.migration_support import load_revision, run_revision, upgrade_revisions


BASE_REVISION = "f9a08e81ae57_init.py"
REVISION = "a12fa14db11d_part_task_many_to_many.py"


def test_revision_moves_parts_from_task_id_to_association_table():
    engine = create_engine("sqlite://")
    revision = load_revision(REVISION)

    with engine.begin() as connection:
        upgrade_revisions(connection, BASE_REVISION)
        run_revision(connection, revision)

        inspector = inspect(connection)
        assert "task_parts" in inspector.get_table_names()
        assert "task_id" not in {
            column["name"] for column in inspector.get_columns("parts")
        }

        run_revision(connection, revision, "downgrade")
        inspector = inspect(connection)
        assert "task_parts" not in inspector.get_table_names()
        assert "task_id" in {
            column["name"] for column in inspector.get_columns("parts")
        }

    engine.dispose()
