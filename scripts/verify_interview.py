"""Optional live smoke check. Uses synthetic text, a scratch index and the configured Groq account."""
import io
import os
from pathlib import Path
import secrets
import subprocess
import sys
import tempfile
import time


def run():
    import jwt
    from fastapi.testclient import TestClient
    from pypdf import PdfWriter
    from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject
    import main

    email = "synthetic@example.test"
    token = jwt.encode({"sub": email, "exp": int(time.time()) + 600}, os.environ["JWT_SECRET"], algorithm="HS256")
    client = TestClient(main.app, headers={"Authorization": "Bearer " + token})
    text = "Built a Python scheduler with a priority queue. Tested tie handling and measured queue latency."
    writer = PdfWriter()
    page = writer.add_blank_page(width=540, height=200)
    font = DictionaryObject({NameObject("/Type"): NameObject("/Font"), NameObject("/Subtype"): NameObject("/Type1"),
                             NameObject("/BaseFont"): NameObject("/Helvetica")})
    page[NameObject("/Resources")] = DictionaryObject({NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})})
    stream = DecodedStreamObject()
    stream.set_data(f"BT /F1 10 Tf 10 50 Td ({text}) Tj ET".encode())
    page[NameObject("/Contents")] = writer._add_object(stream)
    content = io.BytesIO()
    writer.write(content)
    response = client.post("/ingest-resume", files={"file": ("synthetic.pdf", content.getvalue(), "application/pdf")})
    response.raise_for_status()
    assert response.json()["chunks_stored"] > 0
    print("PASS PDF extraction, embedding and scratch resume index", flush=True)
    questions = client.post("/generate-questions")
    questions.raise_for_status()
    data = questions.json()
    assert len(data.get("questions", [])) >= 3, "Question generation returned its failure state"
    result = client.post("/evaluate-answer", json={"question": data["questions"][0], "excerpt": data["excerpts"][0],
                         "answer": "I used a priority queue and tested equal-priority tasks for stable execution."})
    result.raise_for_status()
    assert result.json()["fallback"] is False and result.json()["resume_context_available"]
    behavioral = client.get("/behavioral-questions").json()["questions"][0]
    review = client.post("/behavioral-feedback", json={"question": behavioral, "answer":
        "Two teammates disagreed on scheduling policy. I wrote a tie-handling test and we agreed on the expected order."})
    review.raise_for_status()
    assert review.json()["feedback"].strip()
    hint = client.post("/tutor/hint", json={"problem_title":"Factorial", "problem_description":"Compute n factorial.",
        "code":"def solve(n): return 0", "language":"python", "has_draft":True, "last_verdict":"Wrong answer",
        "level":1, "focus":"intermediate"})
    hint.raise_for_status()
    assert hint.json()["hint"].strip() and not hint.json()["fallback"]
    print("PASS live technical questions, grounded answer review, behavioral feedback and contextual tutor hint")


if __name__ == "__main__":
    if "--worker" in sys.argv:
        run()
    else:
        from dotenv import load_dotenv
        backend = Path(__file__).resolve().parents[1] / "backend"
        load_dotenv(backend / ".env")
        with tempfile.TemporaryDirectory(prefix="tutor-interview-") as work:
            env = dict(os.environ, PYTHONPATH=str(backend), JWT_SECRET=secrets.token_hex(32),
                       HF_HUB_OFFLINE="1", ANONYMIZED_TELEMETRY="False")
            subprocess.run([sys.executable, str(Path(__file__).resolve()), "--worker"], env=env, cwd=work, check=True)
