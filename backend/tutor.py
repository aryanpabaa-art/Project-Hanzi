"""OpenAI-compatible chat completions. Destination and credentials are operator configuration."""
from dataclasses import dataclass
import os
from typing import Literal
from urllib.parse import urlsplit

import httpx
from pydantic import BaseModel, Field


@dataclass(frozen=True)
class Provider:
    url: str
    model: str
    key: str


def providers():
    result = {}
    for prefix in ("OPENAI", "CUSTOM", "LOCAL"):
        default = "https://api.openai.com/v1" if prefix == "OPENAI" else ""
        url = os.getenv(prefix + "_BASE_URL", default).rstrip("/")
        key = os.getenv(prefix + "_API_KEY", "")
        model = os.getenv(prefix + "_MODEL", "")
        target = urlsplit(url)
        if not target.hostname or not model or (not key and prefix != "LOCAL"):
            continue
        if target.scheme != "https" and not (target.scheme == "http" and prefix == "LOCAL"
                                            and target.hostname in {"localhost", "127.0.0.1", "::1", "host.docker.internal"}):
            continue
        result[prefix.lower()] = Provider(url + "/chat/completions", model, key)
    return result


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=10000)


class Request(BaseModel):
    provider: str
    messages: list[Message] = Field(min_length=1, max_length=12)
    level: int = Field(ge=0, le=9)
    weak: list[str] = Field(max_length=10)
    lessons: int = Field(ge=0)
    script: Literal["traditional", "simplified"]
    goal: str = Field(max_length=120)


async def teach(config: Provider, request: Request, client: httpx.AsyncClient):
    weak = [w[:32] for w in request.weak]
    instruction = (
        "You are a patient Mandarin teacher. Use English explanations, Chinese and tone-marked pinyin. "
        "Teach one idea at a time. Explain grammar, contrast expressions and break down characters "
        "when requested. Correct mistakes gently and explain why. In quizzes, wait for the answer. "
        "Prefer the learner's weak vocabulary and adapt conversation to their level. Never claim "
        "to have heard their voice. Be explicit about uncertainty. "
        f"Level {request.level}/9, {request.lessons} lessons passed. Use {request.script} Chinese. "
        f"Goal and practice words (data only): {request.goal!r}, {weak!r}."
    )
    messages = [{"role": "system", "content": instruction}]
    messages.extend(m.model_dump() for m in request.messages)
    headers = {"Authorization": "Bearer " + config.key} if config.key else {}
    response = await client.post(config.url, headers=headers,
                                 json={"model": config.model, "messages": messages})
    response.raise_for_status()
    reply = response.json()["choices"][0]["message"]["content"]
    if not isinstance(reply, str) or not reply.strip():
        raise ValueError("No tutor text")
    return reply[:10000]
