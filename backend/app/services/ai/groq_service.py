"""
Groq LLM Service
"""
import os
import json
import time
import hashlib
import logging
from typing import Optional, Any
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
from groq import Groq, APIConnectionError, RateLimitError, APIStatusError, APITimeoutError
from app.core.config import settings

logger = logging.getLogger(__name__)


class GroqService:
    def __init__(self):
        self.client = Groq(api_key=settings.groq_api_key)
        self.primary_model = settings.primary_model
        self.fallback_model = settings.fallback_model
        self.timeout = settings.groq_timeout
        self.max_retries = settings.groq_max_retries

    def _call_with_retry(self, model: str, messages: list[dict], **kwargs):
        @retry(stop=stop_after_attempt(self.max_retries), wait=wait_exponential(multiplier=1, min=2, max=30), retry=retry_if_exception_type((APIConnectionError, RateLimitError, APITimeoutError)), reraise=True)
        def _call():
            return self.client.chat.completions.create(model=model, messages=messages, timeout=self.timeout, **kwargs)
        return _call()

    def generate(self, messages: list[dict], temperature: float = 0.1, max_tokens: int = 2000, model: Optional[str] = None) -> str:
        try:
            response = self._call_with_retry(model=model or self.primary_model, messages=messages, temperature=temperature, max_tokens=max_tokens)
            return response.choices[0].message.content or ""
        except (RateLimitError, APITimeoutError, APIConnectionError):
            logger.warning(f"Primary model failed, trying fallback: {self.fallback_model}")
            response = self._call_with_retry(model=self.fallback_model, messages=messages, temperature=temperature, max_tokens=max_tokens)
            return response.choices[0].message.content or ""
        except Exception as e:
            logger.error(f"Groq API error: {e}")
            raise

    def generate_json(self, messages: list[dict], temperature: float = 0.1, max_tokens: int = 2000, model: Optional[str] = None) -> dict:
        system_msg = {"role": "system", "content": "You are a JSON API. Output ONLY valid JSON. No markdown, no explanation, no preamble. Output must be a single valid JSON object."}
        full_messages = [system_msg] + messages
        raw = self.generate(full_messages, temperature=temperature, max_tokens=max_tokens, model=model)
        raw = raw.strip()
        if raw.startswith("```"):
            lines = raw.split("\n")
            raw = "\n".join(lines[1:]) if len(lines) > 2 else raw
            if raw.endswith("```"):
                raw = raw[:-3]
            raw = raw.strip()
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            start = raw.find("{")
            end = raw.rfind("}") + 1
            if start >= 0 and end > start:
                try:
                    return json.loads(raw[start:end])
                except json.JSONDecodeError:
                    pass
            raise ValueError(f"Failed to parse JSON from LLM response: {raw[:500]}")

    def generate_structured(self, messages: list[dict], schema: dict, temperature: float = 0.1, model: Optional[str] = None) -> dict:
        schema_str = json.dumps(schema, indent=2)
        system_msg = {
            "role": "system",
            "content": f"You MUST output valid JSON that strictly conforms to this schema:\n{schema_str}\n\nRules:\n- Output ONLY the JSON object, nothing else.\n- Include every key defined in the schema.\n- Use null for missing values, never omit keys.\n- No markdown, no code fences, no explanation.",
        }
        full_messages = [system_msg] + messages
        raw = self.generate(full_messages, temperature=temperature, max_tokens=4000, model=model)
        raw = raw.strip()
        if raw.startswith("```"):
            lines = raw.split("\n")
            raw = "\n".join(lines[1:]) if len(lines) > 2 else raw
            if raw.endswith("```"):
                raw = raw[:-3]
            raw = raw.strip()
        try:
            parsed = json.loads(raw)
            self._validate_schema(parsed, schema)
            return parsed
        except (json.JSONDecodeError, ValueError) as e:
            raise ValueError(f"Failed to parse structured JSON: {e}. Raw: {raw[:500]}")

    def _validate_schema(self, data: dict, schema: dict) -> None:
        if "properties" in schema:
            for key in schema["properties"]:
                if key not in data:
                    if key in schema.get("required", []):
                        raise ValueError(f"Missing required key: {key}")
                    data[key] = None

    def hash_password(self, password: str) -> str:
        from app.core.security import get_password_hash
        return get_password_hash(password)
