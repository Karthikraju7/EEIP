import difflib
import re
from typing import List

from langchain_google_genai import ChatGoogleGenerativeAI

from app.config import settings
from app.loaders import load_documents_from_bytes

MAX_BLOCK_CHARS = 600
MAX_DIFF_CHARS = 12000

COMPARE_PROMPT = """You are comparing two versions of a software engineering document.

Old version: v{old_version} ({old_name})
New version: v{new_version} ({new_name})

Below are the changes found by comparing the text of the two versions. Each change shows text REMOVED from the old version and text ADDED in the new version. {note}

Instructions:
- Describe only what the changes below show. Do not guess about parts that are not listed.
- Say what was added, removed or modified, and why it may matter to the team, but never invent reasons.
- If a change looks like formatting or wording only, say so.
- Respond in plain text only. Do NOT use Markdown, bold, or tables.
- Start with one short overview sentence, then list the key changes one per line, each starting with a dash.

Changes:
{diff}
"""


def _split_sentences(file_bytes: bytes, filename: str) -> List[str]:
    docs = load_documents_from_bytes(file_bytes, filename)
    text = "\n\n".join(d.page_content for d in docs)

    sentences: List[str] = []
    for paragraph in re.split(r"\n\s*\n", text):
        paragraph = re.sub(r"\s+", " ", paragraph).strip()
        if not paragraph:
            continue
        sentences.extend(s.strip() for s in re.split(r"(?<=[.!?])\s+", paragraph) if s.strip())
    return sentences


def _clip(text: str) -> str:
    return text if len(text) <= MAX_BLOCK_CHARS else text[:MAX_BLOCK_CHARS] + "..."


def _diff_blocks(old: List[str], new: List[str]) -> List[str]:
    matcher = difflib.SequenceMatcher(a=old, b=new, autojunk=False)
    blocks: List[str] = []

    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            continue
        removed = " ".join(old[i1:i2])
        added = " ".join(new[j1:j2])

        lines = []
        if removed:
            lines.append("REMOVED: " + _clip(removed))
        if added:
            lines.append("ADDED: " + _clip(added))
        blocks.append(f"[{len(blocks) + 1}] " + "\n".join(lines))

    return blocks


def _fit(blocks: List[str]) -> tuple[List[str], bool]:
    shown: List[str] = []
    total = 0
    for block in blocks:
        if shown and total + len(block) > MAX_DIFF_CHARS:
            return shown, True
        shown.append(block)
        total += len(block)
    return shown, False


def _text_of(content) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(part.get("text", "") for part in content if isinstance(part, dict))
    return str(content)


def compare_versions(
    old_name: str,
    old_version: int,
    old_bytes: bytes,
    old_filename: str,
    new_name: str,
    new_version: int,
    new_bytes: bytes,
    new_filename: str,
) -> dict:
    old_sentences = _split_sentences(old_bytes, old_filename)
    new_sentences = _split_sentences(new_bytes, new_filename)

    if not old_sentences or not new_sentences:
        raise ValueError("One of the versions has no readable text to compare")

    blocks = _diff_blocks(old_sentences, new_sentences)

    if not blocks:
        return {
            "summary": f"No textual changes were found between v{old_version} and v{new_version}.",
            "changed_sections": 0,
            "truncated": False,
        }

    shown, truncated = _fit(blocks)

    note = ""
    if truncated:
        note = (
            f"The list is truncated: only the first {len(shown)} of {len(blocks)} changes are shown, "
            "so say clearly that this summary is partial."
        )

    prompt = COMPARE_PROMPT.format(
        old_version=old_version,
        old_name=old_name,
        new_version=new_version,
        new_name=new_name,
        note=note,
        diff="\n\n".join(shown),
    )

    llm = ChatGoogleGenerativeAI(
        model=settings.gemini_chat_model,
        google_api_key=settings.google_api_key,
        temperature=0.2,
    )
    response = llm.invoke(prompt)

    return {
        "summary": _text_of(response.content).strip(),
        "changed_sections": len(blocks),
        "truncated": truncated,
    }