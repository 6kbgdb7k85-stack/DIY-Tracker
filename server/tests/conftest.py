import pytest

from app import app
from config import db


@pytest.fixture
def app_context():
    app.config.update(
        TESTING=True,
        SQLALCHEMY_DATABASE_URI="sqlite://",
        JWT_SECRET_KEY="pytest-test-secret-key-long-enough-for-hmac-sha256",
    )

    with app.app_context():
        db.drop_all()
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app_context):
    return app_context.test_client()


@pytest.fixture
def db_session(app_context):
    return db.session
