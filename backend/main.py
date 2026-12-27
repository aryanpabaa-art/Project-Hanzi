import os
import secrets
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import FastAPI, Header, HTTPException, Depends
import httpx
from pydantic import BaseModel, field_validator

from .storage import Storage
from .tutor import Request, providers, teach

storage = Storage(os.getenv("DATABASE_URL", "sqlite:///./hanzi.db"))


def authorize(authorization: Annotated[str | None, Header()] = None):
    token = os.getenv("HANZI_TOKEN", "")
    if not token or not secrets.compare_digest((authorization or "").encode(), ("Bearer " + token).encode()):
        raise HTTPException(401, "Access token required")


@asynccontextmanager
async def lifespan(app):
    storage.migrate()
    yield
    storage.engine.dispose()


app = FastAPI(title="Project Hanzi", lifespan=lifespan, docs_url=None,
              redoc_url=None, openapi_url=None, dependencies=[Depends(authorize)])


class Backup(BaseModel):
    state: dict

    @field_validator("state")
    @classmethod
    def check(cls, value):
        fields = {"profile": dict, "history": list, "cards": dict, "custom": list,
                  "lists": dict, "passed": list, "seconds": dict, "conversation": list}
        if value.get("version") != 1 or any(not isinstance(value.get(k), typ) for k, typ in fields.items()):
            raise ValueError("Unsupported backup")
        if not isinstance(value["lists"].get("My words"), list):
            raise ValueError("Missing library")
        return value


@app.get("/api/status")
def status():
    return {"providers": list(providers())}


@app.get("/api/backup")
def backup():
    record = storage.read()
    if not record:
        raise HTTPException(404, "No server backup exists yet.")
    return record


@app.put("/api/backup")
def store(payload: Backup):
    try:
        return {"updated_at": storage.put(payload.state)}
    except ValueError:
        raise HTTPException(422, "Invalid or oversized backup.")


@app.post("/api/tutor")
async def tutor(request: Request):
    config = providers().get(request.provider)
    if not config:
        raise HTTPException(400, "Provider is not configured.")
    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            return {"reply": await teach(config, request, client)}
    except (httpx.HTTPError, KeyError, IndexError, ValueError, TypeError):
        raise HTTPException(502, "Tutor unavailable. Check the configured model and provider.")
