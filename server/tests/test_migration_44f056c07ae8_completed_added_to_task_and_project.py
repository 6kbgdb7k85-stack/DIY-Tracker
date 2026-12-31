from sqlalchemy import create_engine, inspect

from tests.migration_support import load_revision, run_revision, upgrade_revisions


REVISION = "44f056c07ae8_completed_added_to_task_and_project.py"


def test_revision_adds_and_removes_completion_columns():
    engine = create_engine("sqlite://")
    revision = load_revision(REVISION)

    with engine.begin() as connection:
        upgrade_revisions(
            connection,
            "f9a08e81ae57_init.py",
            "a12fa14db11d_part_task_many_to_many.py",
            "a4b44b324a12_tools_split_from_parts.py",
        )
        run_revision(connection, revision)

        inspector = inspect(connection)
        for table in ("projects", "tasks"):
            assert "completed" in {
                column["name"] for column in inspector.get_columns(table)
            }

        run_revision(connection, revision, "downgrade")
        inspector = inspect(connection)
        for table in ("projects", "tasks"):
            assert "completed" not in {
                column["name"] for column in inspector.get_columns(table)
            }

    engine.dispose()
