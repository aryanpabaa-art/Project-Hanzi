import asyncio
import json
from fastapi.testclient import TestClient
import httpx
import pytest
from backend import main
from backend.storage import Storage
from backend.tutor import Provider, Request, teach


@pytest.fixture
def client(monkeypatch, tmp_path):
    monkeypatch.setenv("HANZI_TOKEN", "test-access-only")
    monkeypatch.setattr(main, "storage", Storage("sqlite:///" + str(tmp_path / "test.db")))
    with TestClient(main.app) as api:
        yield api


def test_auth_blank_and_wrong(client, monkeypatch):
    assert client.get("/api/status").status_code == 401
    assert client.get("/api/status", headers={"Authorization":"Bearer bad"}).status_code == 401
    monkeypatch.setenv("HANZI_TOKEN", "")
    assert client.get("/api/status", headers={"Authorization":"Bearer "}).status_code == 401


def test_data_round_trip(client):
    client.headers["Authorization"] = "Bearer test-access-only"
    assert client.get("/api/backup").status_code == 404
    assert client.put("/api/backup", json={"state": {"version": 0}}).status_code == 422
    sample = dict(version=1,profile={"name":"学生"},history=[],cards={},custom=[],
                  lists={"My words":[]},passed=[],seconds={},conversation=[])
    for n in [10, 100]:
        sample["seconds"]["2026-12-26"] = n
        assert client.put("/api/backup", json={"state":sample}).status_code == 200
        main.storage.migrate()
        assert client.get("/api/backup").json()["state"] == sample


def test_tutor_rejects_unknown_provider_and_roles(client):
    client.headers["Authorization"] = "Bearer test-access-only"
    payload = dict(provider="unknown", messages=[dict(role="user",content="Hello")],
                   level=0, weak=["学习"], lessons=1, script="simplified", goal="Travel")
    assert client.post("/api/tutor", json=payload).status_code == 400
    payload["messages"][0]["role"]="system"
    assert client.post("/api/tutor", json=payload).status_code == 422


def test_tutor_context_mock():
    def check(req):
        assert "学习" in json.loads(req.content)["messages"][0]["content"]
        assert req.headers.get("Authorization") == "Bearer fixture"
        return httpx.Response(200, json={"choices":[{"message":{"content":"OK"}}]})
    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(check)) as client:
            r = Request(provider="test",messages=[{"role":"user","content":"Hello"}],
                        level=1,weak=["学习"],lessons=3,script="simplified",goal="Read")
            return await teach(Provider("https://example.test/v1","test","fixture"),r,client)
    assert asyncio.run(run())=="OK"
