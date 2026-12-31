import pytest
from marshmallow import ValidationError

from models import Part, Project, Task, Tool, ToolSchema, User, UserSchema


def test_user_hashes_password_and_authenticates_without_exposing_hash():
    user = User(username="ada")
    user.password_hash = "correct-horse"

    assert user._password_hash != "correct-horse"
    assert user.authenticate("correct-horse")
    assert not user.authenticate("wrong-password")
    with pytest.raises(AttributeError, match="may not be viewed"):
        _ = user.password_hash


def test_user_schema_rejects_an_existing_username(db_session):
    db_session.add(User(username="existing"))
    db_session.commit()

    with pytest.raises(ValidationError, match="already in use"):
        UserSchema(only=("username",)).load({"username": "existing"})


@pytest.mark.parametrize(
    ("payload", "expected_field"),
    [
        ({"name": "", "cost": 10}, "name"),
        ({"name": "Saw", "cost": -1}, "cost"),
    ],
)
def test_tool_schema_rejects_invalid_name_or_negative_cost(payload, expected_field):
    with pytest.raises(ValidationError) as error:
        ToolSchema().load(payload)

    assert expected_field in error.value.messages


def test_model_relationships_connect_user_project_task_parts_and_tools(db_session):
    user = User(username="ada")
    project = Project(name="Workshop", user=user)
    task = Task(name="Build bench", project=project)
    part = Part(name="Oak board", task=task, user=user)
    tool = Tool(name="Saw", user=user)
    task.tools.append(tool)

    db_session.add(user)
    db_session.commit()

    assert project in user.projects
    assert task in project.tasks
    assert part in task.parts
    assert tool in user.tools
    assert task in tool.tasks
