import io
import unittest
from fastapi import HTTPException, UploadFile
from pypdf import PdfWriter
from resume_pdf import MAX_PDF_BYTES, read_resume


class ResumeLimitTests(unittest.IsolatedAsyncioTestCase):
    async def test_oversized_file(self):
        with self.assertRaises(HTTPException) as error:
            await read_resume(UploadFile(io.BytesIO(b"x" * (MAX_PDF_BYTES + 1))))
        self.assertEqual(error.exception.status_code, 413)

    async def test_page_limit(self):
        writer = PdfWriter()
        for _ in range(21):
            writer.add_blank_page(width=100, height=100)
        content = io.BytesIO()
        writer.write(content)
        content.seek(0)
        with self.assertRaises(HTTPException) as error:
            await read_resume(UploadFile(content))
        self.assertEqual(error.exception.status_code, 413)
