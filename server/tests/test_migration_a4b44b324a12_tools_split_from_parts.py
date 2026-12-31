from sqlalchemy import create_engine, inspect

from tests.migration_support import load_revision, run_revision, upgrade_revisions


REVISION = "a4b44b324a12_tools_split_from_parts.py"


def test_revision_separates_tools_and_restores_previous_schema_on_downgrade():
    engine = create_engine("sqlite://")
    revision = load_revision(REVISION)

    with engine.begin() as connection:
        upgrade_revisions(
            connection,
            "f9a08e81ae57_init.py",
            "a12fa14db11d_part_task_many_to_many.py",
        )
        run_revision(connection, revision)

        inspector = inspect(connection)
        assert {"tools", "task_tools"} <= set(inspector.get_table_names())
        part_columns = {column["name"] for column in inspector.get_columns("parts")}
        assert "task_id" in part_columns
        assert "part_type" not in part_columns
        assert "task_parts" not in inspector.get_table_names()

        run_revision(connection, revision, "downgrade")
        inspector = inspect(connection)
        assert {"tools", "task_tools"}.isdisjoint(inspector.get_table_names())
        assert "task_parts" in inspector.get_table_names()
        part_columns = {column["name"] for column in inspector.get_columns("parts")}
        assert "part_type" in part_columns
        assert "task_id" not in part_columns

    engine.dispose()
