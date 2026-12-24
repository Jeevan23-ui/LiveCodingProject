import io

from fastapi import HTTPException, UploadFile
from pypdf import PdfReader
from pypdf.errors import PdfReadError


MAX_PDF_BYTES = 5 * 1024 * 1024


async def read_resume(file: UploadFile):
    contents = await file.read(MAX_PDF_BYTES + 1)
    if len(contents) > MAX_PDF_BYTES:
        raise HTTPException(413, "Choose a PDF under 5 MiB.")
    return resume_text(contents)


def resume_text(contents: bytes) -> tuple[str, int]:
    try:
        reader = PdfReader(io.BytesIO(contents))
        if reader.is_encrypted:
            raise PdfReadError("Encrypted PDF")
        if len(reader.pages) > 20:
            raise HTTPException(413, "Choose a resume with at most 20 pages.")
        pages = []
        total = 0
        for page in reader.pages:
            text = page.extract_text() or ""
            total += len(text)
            if total > 40000:
                raise HTTPException(413, "Resume text exceeds 40,000 characters.")
            pages.append(text)
        return "\n".join(pages).strip(), len(pages)
    except PdfReadError:
        raise HTTPException(400, "Could not read this PDF. Upload a readable, unencrypted PDF.") from None
