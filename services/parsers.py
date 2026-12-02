"""
NSEP 2.0 - Document Parsing Service
Safely extracts raw plain text from PDF, DOCX, TXT, and Markdown files.
"""

from pathlib import Path


def extract_text(file_path: str) -> str:
    """
    Extract text content from uploaded document path.
    Supports PDF (via pypdf/pdfminer/pymupdf if installed, fallback to binary regex),
    DOCX (via python-docx if installed, fallback to zip xml read), and UTF-8 text/markdown.
    """
    path = Path(file_path)
    if not path.exists():
        return ""

    suffix = path.suffix.lower()

    # Plain text / Markdown
    if suffix in [".txt", ".md"]:
        try:
            return path.read_text(encoding="utf-8", errors="ignore")
        except Exception:
            return ""

    # PDF format
    if suffix == ".pdf":
        # Attempt pypdf
        try:
            import pypdf
            reader = pypdf.PdfReader(str(path))
            pages = [page.extract_text() or "" for page in reader.pages]
            return "\n\n".join(pages).strip()
        except ImportError:
            pass
        except Exception:
            pass

        # Attempt pdfplumber
        try:
            import pdfplumber
            with pdfplumber.open(str(path)) as pdf:
                return "\n\n".join([page.extract_text() or "" for page in pdf.pages]).strip()
        except ImportError:
            pass
        except Exception:
            pass

        # Fallback basic ASCII extraction
        try:
            raw = path.read_bytes()
            import re
            strings = re.findall(rb"[\x20-\x7e\n\t]{4,}", raw)
            return b" ".join(strings).decode("ascii", errors="ignore")
        except Exception:
            return ""

    # DOCX format
    if suffix == ".docx":
        try:
            import docx
            doc = docx.Document(str(path))
            return "\n".join([p.text for p in doc.paragraphs if p.text.strip()])
        except ImportError:
            pass
        except Exception:
            pass

        # Fallback zip extract
        try:
            import zipfile
            import xml.etree.ElementTree as ET
            with zipfile.ZipFile(str(path)) as z:
                xml_content = z.read("word/document.xml")
                tree = ET.fromstring(xml_content)
                text = " ".join([node.text for node in tree.iter() if node.text])
                return text.strip()
        except Exception:
            return ""

    # Generic read
    try:
        return path.read_text(encoding="utf-8", errors="ignore")
    except Exception:
        return ""
