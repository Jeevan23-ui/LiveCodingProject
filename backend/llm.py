"""Groq adapter for the prep service.

The key is read from GROQ_API_KEY, loaded from backend/.env by main.py.
"""
import json
import os

import requests
from fastapi import HTTPException

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

# Big model for good hints and scoring. If you hit the daily limit, set the environment
# variable GROQ_MODEL=llama-3.1-8b-instant (more requests per day, slightly weaker answers).
GROQ_MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-20b")


def _chat(prompt: str, timeout: int, temperature: float, json_mode: bool) -> str:
    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key or api_key == "paste_your_groq_api_key_here":
        raise HTTPException(503, "The tutor needs a Groq API key.")

    body = {
        "model": GROQ_MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": temperature,
    }
    if json_mode:
        body["response_format"] = {"type": "json_object"}

    response = requests.post(
        GROQ_URL,
        headers={"Authorization": f"Bearer {api_key}"},
        json=body,
        timeout=timeout,
    )
    if response.status_code in (401, 403):
        raise HTTPException(503, "Groq declined the configured API key.")
    if response.status_code == 429:
        raise HTTPException(429, "Groq reached its rate limit. Try again shortly.")
    response.raise_for_status()
    try:
        content = response.json()["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError, ValueError):
        raise ValueError("Groq returned an unexpected response.") from None
    if not isinstance(content, str) or not content.strip():
        raise ValueError("Groq returned an empty response.")
    return content


def ask_llm(prompt: str, timeout: int = 60) -> str:
    return _chat(prompt, timeout, temperature=0.6, json_mode=False).strip()


def ask_llm_json(prompt: str, timeout: int = 60):
    """Asks the model for JSON only, with a low temperature so scores stay steady."""
    return json.loads(_chat(prompt, timeout, temperature=0.2, json_mode=True))
