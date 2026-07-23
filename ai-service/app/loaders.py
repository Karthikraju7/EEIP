import os
import tempfile
from typing import List

from langchain_core.documents import Document
from langchain_community.document_loaders import PyPDFLoader, Docx2txtLoader, TextLoader


class UnsupportedFileTypeError(Exception):
    pass


def load_documents_from_bytes(file_bytes: bytes, filename: str) -> List[Document]:
    """
    Writes the uploaded file to a temp path (LangChain's community loaders
    expect a filesystem path) and returns parsed LangChain Documents.
    Supports PDF, DOCX, TXT only — matches what the frontend accepts.
    """
    ext = os.path.splitext(filename)[1].lower()

    loader_map = {
        ".pdf": PyPDFLoader,
        ".docx": Docx2txtLoader,
        ".txt": TextLoader,
    }

    if ext not in loader_map:
        raise UnsupportedFileTypeError(f"Unsupported file type: {ext or 'unknown'}")

    with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
        tmp.write(file_bytes)
        tmp_path = tmp.name

    try:
        loader_cls = loader_map[ext]
        loader = loader_cls(tmp_path)
        docs = loader.load()
    finally:
        os.unlink(tmp_path)

    return docs
