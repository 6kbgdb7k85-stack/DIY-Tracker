import logging.config
import runpy
from contextlib import nullcontext
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock

import alembic
import pytest
from sqlalchemy import MetaData

from config import app


ENV_PATH = Path(__file__).resolve().parents[1] / "migrations" / "env.py"


@pytest.mark.parametrize("offline", [True, False])
def test_migration_environment_configures_and_runs_in_both_modes(
    monkeypatch, offline
):
    migration_config = SimpleNamespace(
        config_file_name=None,
        cmd_opts=SimpleNamespace(autogenerate=False),
        set_main_option=Mock(),
        get_main_option=Mock(return_value="sqlite:///offline.db"),
    )
    migration_context = SimpleNamespace(
        config=migration_config,
        is_offline_mode=Mock(return_value=offline),
        configure=Mock(),
        begin_transaction=nullcontext,
        run_migrations=Mock(),
    )
    connection = object()
    engine = SimpleNamespace(
        url=SimpleNamespace(
            render_as_string=Mock(return_value="sqlite:///test%database.db")
        ),
        connect=Mock(return_value=nullcontext(connection)),
    )
    metadata = MetaData()
    database = SimpleNamespace(
        get_engine=Mock(return_value=engine),
        engine=engine,
        metadata=metadata,
        configure_args={},
    )
    migrate_extension = SimpleNamespace(db=database, configure_args={})

    monkeypatch.setattr(alembic, "context", migration_context)
    monkeypatch.setattr(logging.config, "fileConfig", Mock())
    monkeypatch.setitem(app.extensions, "migrate", migrate_extension)

    with app.app_context():
        environment = runpy.run_path(str(ENV_PATH))

    migration_config.set_main_option.assert_called_once_with(
        "sqlalchemy.url", "sqlite:///test%%database.db"
    )
    migration_context.run_migrations.assert_called_once()
    assert environment["get_metadata"]() is metadata

    if offline:
        migration_context.configure.assert_called_once_with(
            url="sqlite:///offline.db",
            target_metadata=metadata,
            literal_binds=True,
        )
        engine.connect.assert_not_called()
    else:
        configure_args = migration_context.configure.call_args.kwargs
        assert configure_args["connection"] is connection
        assert configure_args["target_metadata"] is metadata
        assert callable(configure_args["process_revision_directives"])
        engine.connect.assert_called_once()
