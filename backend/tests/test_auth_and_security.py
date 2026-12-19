"""
tests/test_auth_and_security.py
Authentication and authorization tests for bookmarks, admin, and job endpoints.
"""
from unittest.mock import AsyncMock, patch
from uuid import uuid4
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.config import get_settings


client = TestClient(app)


def test_bookmarks_require_authentication():
    assert client.get("/api/v1/bookmarks").status_code == 401
    assert client.post("/api/v1/bookmarks", json={"article_id": str(uuid4())}).status_code == 401
    assert client.delete(f"/api/v1/bookmarks/{uuid4()}").status_code == 401


def test_admin_and_job_endpoints_require_authentication():
    assert client.get("/api/v1/admin/stats").status_code == 401
    assert client.get("/api/v1/admin/fetch-runs").status_code == 401
    assert client.post("/api/v1/jobs/refresh").status_code == 401
    assert client.post("/api/v1/jobs/digest").status_code == 401


def test_admin_rejects_non_admin_authenticated_user():
    with patch("app.core.security.get_current_user_id", new=AsyncMock(return_value="user_regular_123")):
        resp = client.get("/api/v1/admin/stats", headers={"Authorization": "Bearer fake.jwt.token"})
        assert resp.status_code == 403


def test_admin_accepts_valid_admin_api_key(monkeypatch):
    monkeypatch.setenv("ADMIN_API_KEY", "test-secret-admin-key")
    get_settings.cache_clear()
    try:
        with patch("app.main.run_refresh_job", new=AsyncMock(return_value={"status": "ok"})):
            resp = client.post("/api/v1/jobs/refresh", headers={"X-Admin-Key": "test-secret-admin-key"})
            assert resp.status_code == 200
            assert resp.json()["status"] == "accepted"
    finally:
        get_settings.cache_clear()
