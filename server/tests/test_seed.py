import runpy
import sys
from contextlib import nullcontext
from pathlib import Path
from types import ModuleType


SERVER_ROOT = Path(__file__).resolve().parents[1]


def test_seed_adds_demo_data_without_touching_the_development_database(monkeypatch):
    events = []

    class FakeQuery:
        def __init__(self):
            self.delete_calls = 0

        def delete(self):
            self.delete_calls += 1
            events.append("delete")

    class FakeSession:
        def __init__(self):
            self.added = []
            self.added_many = []
            self.commits = 0

        def add(self, model):
            self.added.append(model)

        def add_all(self, models):
            self.added_many.append(models)

        def commit(self):
            self.commits += 1

    class FakeModel:
        def __init__(self, **kwargs):
            self.__dict__.update(kwargs)
            self.projects = []
            self.parts = []
            self.tasks = []
            self.tools = []

    class FakeApp:
        config = {"SQLALCHEMY_DATABASE_URI": "postgresql://test/db"}

        def app_context(self):
            return nullcontext()

    class FakeDB:
        session = FakeSession()

        def create_all(self):
            events.append("create_all")

    fake_session = FakeDB.session
    fake_models = ModuleType("models")
    model_types = {}
    for name in ("User", "Project", "Task", "Part", "Tool", "TaskTools"):
        model_type = type(name, (FakeModel,), {})
        model_type.query = FakeQuery()
        model_types[name] = model_type
        setattr(fake_models, name, model_type)
    fake_models.db = FakeDB()

    fake_app_module = ModuleType("app")
    fake_app_module.app = FakeApp()
    fake_faker_module = ModuleType("faker")
    fake_faker_module.Faker = lambda: object()

    monkeypatch.setitem(sys.modules, "app", fake_app_module)
    monkeypatch.setitem(sys.modules, "models", fake_models)
    monkeypatch.setitem(sys.modules, "faker", fake_faker_module)

    seeded = runpy.run_path(str(SERVER_ROOT / "seed.py"))

    assert events[0] == "create_all"
    assert events[1:] == ["delete"] * len(model_types)
    assert all(model_type.query.delete_calls == 1 for model_type in model_types.values())
    assert len(fake_session.added) == 4
    assert len(fake_session.added_many) == 1
    assert len(fake_session.added_many[0]) == 3
    assert fake_session.commits == 2
    assert seeded["demo_user"].username == "demo"
    assert seeded["demo_project"].user is seeded["demo_user"]
    assert seeded["demo_task"] in seeded["demo_project"].tasks
    assert seeded["demo_part"] in seeded["demo_task"].parts
