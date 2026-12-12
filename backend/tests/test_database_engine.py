"""The app's engine must survive Postgres dropping idle connections."""
import os
os.environ.setdefault("SECRET_KEY", "test-secret-key-do-not-use-in-production")

from app.database import engine


def test_engine_checks_connections_before_use():
    assert engine.pool._pre_ping is True


def test_engine_recycles_old_connections():
    assert 0 < engine.pool._recycle <= 300
