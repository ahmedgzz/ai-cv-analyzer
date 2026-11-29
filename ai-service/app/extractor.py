import io
from typing import Tuple
import fitz # PyMuPDF
import docx

class ExtractionError(Exception):
    pass

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract clean text from PDF bytes using PyMuPDF."""
    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        text_parts = []
        for page_idx in range(len(doc)):
            page = doc[page_idx]
            page_text = page.get_text("text")
            if page_text:
                text_parts.append(page_text.strip())
        doc.close()
        full_text = "\n\n".join(text_parts).strip()
        if not full_text:
            raise ExtractionError("Le document PDF ne contient pas de texte extractible (il s'agit peut-être d'un document scanné sous forme d'image).")
        return full_text
    except Exception as e:
        if isinstance(e, ExtractionError):
            raise e
        raise ExtractionError(f"Erreur lors de la lecture du fichier PDF : {str(e)}")

def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract clean text from DOCX bytes using python-docx."""
    try:
        file_stream = io.BytesIO(file_bytes)
        doc = docx.Document(file_stream)
        text_parts = []
        for para in doc.paragraphs:
            text = para.text.strip()
            if text:
                text_parts.append(text)
        
        # Also extract table text
        for table in doc.tables:
            for row in table.rows:
                row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if row_cells:
                    text_parts.append(" | ".join(row_cells))

        full_text = "\n".join(text_parts).strip()
        if not full_text:
            raise ExtractionError("Le document DOCX est vide ou ne contient aucun texte exploitable.")
        return full_text
    except Exception as e:
        if isinstance(e, ExtractionError):
            raise e
        raise ExtractionError(f"Erreur lors de la lecture du document DOCX : {str(e)}")

def extract_text(file_bytes: bytes, filename: str) -> str:
    """Detect file type and extract clean plain text."""
    lower_name = filename.lower()
    if lower_name.endswith(".pdf"):
        return extract_text_from_pdf(file_bytes)
    elif lower_name.endswith(".docx") or lower_name.endswith(".doc"):
        return extract_text_from_docx(file_bytes)
    else:
        raise ExtractionError("Format de fichier non pris en charge. Veuillez importer un document PDF ou DOCX.")
