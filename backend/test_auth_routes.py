import importlib
import os
import sys
import time
import types
import unittest
from unittest.mock import Mock, patch

import jwt
from fastapi.testclient import TestClient


class BehavioralQuestionsAuthTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        secret = "test-only-secret-with-at-least-32-bytes"
        chroma = types.ModuleType("chromadb")
        chroma.PersistentClient = Mock()
        transformers = types.ModuleType("sentence_transformers")
        transformers.SentenceTransformer = Mock()
        with patch.dict(os.environ, {"JWT_SECRET": secret}), patch.dict(
            sys.modules, {"chromadb": chroma, "sentence_transformers": transformers}
        ):
            cls.app_module = importlib.import_module("main")
        cls.secret = secret
        cls.client = TestClient(cls.app_module.app)

    def test_requires_valid_token(self):
        url = "/behavioral-questions"
        self.assertEqual(self.client.get(url).status_code, 401)
        self.assertEqual(self.client.get(url, headers={"Authorization": "Bearer invalid"}).status_code, 401)
        for claims in ({"sub": "student@example.test"}, {"exp": int(time.time()) + 60}):
            incomplete = jwt.encode(claims, self.secret, algorithm="HS256")
            self.assertEqual(self.client.get(url, headers={"Authorization": f"Bearer {incomplete}"}).status_code, 401)
        expired = jwt.encode({"sub": "student@example.test", "exp": int(time.time()) - 1}, self.secret, algorithm="HS256")
        self.assertEqual(self.client.get(url, headers={"Authorization": f"Bearer {expired}"}).status_code, 401)
        valid = jwt.encode({"sub": "student@example.test", "exp": int(time.time()) + 60}, self.secret, algorithm="HS256")
        response = self.client.get(url, headers={"Authorization": f"Bearer {valid}"})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["questions"])

    def test_pdf_round_with_controlled_index_and_model(self):
        import io
        from pypdf import PdfWriter
        from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject

        writer = PdfWriter()
        page = writer.add_blank_page(width=300, height=100)
        font = DictionaryObject({NameObject("/Type"): NameObject("/Font"),
            NameObject("/Subtype"): NameObject("/Type1"), NameObject("/BaseFont"): NameObject("/Helvetica")})
        page[NameObject("/Resources")] = DictionaryObject({NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})})
        stream = DecodedStreamObject()
        stream.set_data(b"BT /F1 12 Tf 10 20 Td (Built a Python scheduler.) Tj ET")
        page[NameObject("/Contents")] = writer._add_object(stream)
        pdf = io.BytesIO()
        writer.write(pdf)
        user = "student@example.test"
        token = jwt.encode({"sub": user, "exp": int(time.time()) + 90}, self.secret, algorithm="HS256")
        headers = {"Authorization": "Bearer " + token}
        module = self.app_module
        with patch.object(module, "resume_collection") as index, patch.object(module, "ask_llm_json") as model:
            index.get.return_value = {"ids": [user + "_1"]}
            uploaded = self.client.post("/ingest-resume", headers=headers, files={"file": ("test.pdf", pdf.getvalue(), "application/pdf")})
            self.assertEqual(uploaded.json()["chunks_stored"], 1)
            stored = index.upsert.call_args.kwargs
            self.assertEqual(stored["metadatas"], [{"email": user}])
            index.delete.assert_called_once_with(ids=[user + "_1"])
            index.get.return_value = {"documents": stored["documents"]}
            question = {"question": "How did you schedule tasks?", "excerpt": "Python scheduler"}
            model.return_value = {"questions": [question, {**question, "question": "How did you test it?"},
                                               {**question, "question": "What would you improve?"}]}
            generated = self.client.post("/generate-questions", headers=headers).json()
            self.assertIn(question["question"], generated["questions"])
            model.return_value = dict(relevance=7, depth=6, clarity=8, specificity=7,
                                      strengths="Named the queue.", improvements="Explain tie handling.")
            feedback = self.client.post("/evaluate-answer", headers=headers, json={**question, "answer": "I used a priority queue."}).json()
            self.assertEqual(feedback["overall"], 7)
            self.assertTrue(feedback["resume_context_available"])
            model.side_effect = module.requests.Timeout()
            self.assertIn("error", self.client.post("/generate-questions", headers=headers).json())
            self.assertTrue(self.client.post("/evaluate-answer", headers=headers, json={**question, "answer": "Retry"}).json()["fallback"])
            index.get.assert_called_with(where={"email": user})

    def test_expanded_lessons_provide_three_progressive_hints(self):
        import json
        from pathlib import Path

        directory = Path(__file__).resolve().parents[1] / "src" / "learn" / "courses"
        files = sorted(directory.glob("*.json"))
        self.assertEqual(len(files), 12)
        for path in files:
            with self.subTest(lesson=path.stem):
                exercise = json.loads(path.read_text(encoding="utf-8"))["exercise"]
                module = self.app_module
                hints = []
                with patch.object(module, "ask_llm", side_effect=module.requests.ConnectionError()):
                    for level in (1, 2, 3):
                        request = module.HintRequest(problem_title=exercise["title"],
                            problem_description=exercise["description"], code=exercise["starter"],
                            focus="beginner", language="python", level=level, has_draft=level > 1,
                            previous_hint=hints[-1] if hints else "")
                        hints.append(module.tutor_hint(request, "student@example.test")["hint"])
                clues = module.REVIEWED_CLUES[(exercise["title"].lower(), "beginner")]
                self.assertEqual(len(set(hints)), 3)
                for hint, (clue, _) in zip(hints, clues):
                    self.assertIn(clue, hint)

    def test_guided_pair_hints_progress_and_recover_from_provider_failure(self):
        module = self.app_module
        request = module.HintRequest(problem_title="Count pairs below a limit",
                                     problem_description="Count qualifying index pairs.",
                                     language="python", code="def count_below(values, limit): pass")
        clues = []
        with patch.object(module, "ask_llm", side_effect=module.requests.ConnectionError()) as provider:
            for level in (1, 2, 3):
                request.level = level
                request.previous_hint = clues[-1] if clues else ""
                request.has_draft = level > 1
                clues.append(module.tutor_hint(request, "student@example.test")["hint"])
            self.assertEqual(len(set(clues)), 3)
            self.assertEqual(provider.call_count, 2)


if __name__ == "__main__":
    unittest.main()
