import os
import unittest
from unittest.mock import Mock, patch

import requests
from fastapi import HTTPException

from llm import ask_llm, ask_llm_json


class GroqAdapterTests(unittest.TestCase):
    def setUp(self):
        key = patch.dict(os.environ, {"GROQ_API_KEY": "test-key"})
        key.start()
        self.addCleanup(key.stop)

    def response(self, payload, status=200):
        return Mock(status_code=status, **{"json.return_value": payload})

    @patch("llm.requests.post")
    def test_requests_json_and_applies_timeout(self, post):
        post.return_value = self.response({"choices": [{"message": {"content": '{"question":"Explain the design."}'}}]})
        self.assertEqual(ask_llm_json("prompt", timeout=15), {"question": "Explain the design."})
        self.assertEqual(post.call_args.kwargs["timeout"], 15)
        self.assertEqual(post.call_args.kwargs["json"]["response_format"], {"type": "json_object"})

    @patch("llm.requests.post")
    def test_rejects_incomplete_and_empty_responses(self, post):
        for payload in ({}, {"choices": []}, {"choices": [{"message": {"content": None}}]}):
            with self.subTest(payload=payload):
                post.return_value = self.response(payload)
                with self.assertRaises(ValueError):
                    ask_llm("prompt")

    @patch("llm.requests.post")
    def test_handles_auth_and_rate_limits_without_retry(self, post):
        for status, expected in ((401, 503), (403, 503), (429, 429)):
            with self.subTest(status=status):
                post.reset_mock()
                post.return_value = self.response({}, status)
                with self.assertRaises(HTTPException) as error:
                    ask_llm("prompt")
                self.assertEqual(error.exception.status_code, expected)
                post.assert_called_once()

    @patch("llm.requests.post", side_effect=requests.Timeout)
    def test_timeout_reaches_callers_for_fallback(self, post):
        with self.assertRaises(requests.Timeout):
            ask_llm("prompt")
        post.assert_called_once()

    @patch("llm.requests.post")
    def test_missing_key_never_calls_provider(self, post):
        with patch.dict(os.environ, {"GROQ_API_KEY": ""}):
            with self.assertRaises(HTTPException) as error:
                ask_llm("prompt")
        self.assertEqual(error.exception.status_code, 503)
        post.assert_not_called()
