# This script was made for extracting the content from the "Stronger Than Espresso" participant guide PDF and converting it into Markdown files. 
# It processes each section of the PDF, extracts text, images, and tables, and formats them appropriately for Markdown output.
# Made by Kenna Herod-Vidal
import os
import re
import sys
from typing import Any, cast

import pymupdf

if sys.stdout.encoding and sys.stdout.encoding.lower() != "utf-8":
    reconfigure = getattr(sys.stdout, "reconfigure", None)
    if callable(reconfigure):
        reconfigure(encoding="utf-8")

PDF_PATH = "5.3.18 PG STE USA English for pdf.pdf"
OUTPUT_DIR = "output_markdown"
PUBLIC_IMG_DIR = os.path.join(OUTPUT_DIR, "public")
REL_PUBLIC_PATH = "../../../public"

# This is the number of pages to offset the book's internal page numbers to match the PDF's page count. 
PAGE_OFFSET = 14

# These are all of the page ranges for each section of the PDF to extract. The first number is the starting page (inclusive) and the second number is the ending page (inclusive).
# The page numbers are based on the book's internal numbering, not the PDF's page count.
DOCUMENT_SECTIONS = [
    ("Welcome", "Welcome", 3, 6),
    ("Introduction", "Introduction", 7, 14),
    ("Sections_Summary", "Sections Summary", 15, 15),
    # Section 1
    ("Section_1_Overview", "Section 1: The Awakening: You Are Not Alone", 17, 17),
    ("Chapter_01", "Chapter 1: Espresso and You", 19, 27),
    ("Chapter_02", "Chapter 2: Your “Aha” Moment", 29, 34),
    ("Chapter_03", "Chapter 3: Feelings Assessment", 35, 39),
    ("Chapter_04", "Chapter 4: Coping Mechanisms", 41, 49),
    ("Section_1_Summary", "Section One Summary", 51, 52),
    # Section 2
    ("Section_2_Overview", "Section 2: Recognizing Patterns of Behavior", 53, 53),
    ("Chapter_05", "Chapter 5: Reoccurring Themes", 55, 69),
    ("Chapter_06", "Chapter 6: Your Behaviors, Set Boundaries", 71, 101),
    ("Chapter_07", "Chapter 7: Inner Music", 103, 111),
    ("Chapter_08", "Chapter 8: Communication Hooks, Medical Impact", 113, 150),
    ("Section_2_Summary", "Section Two Summary", 151, 152),
    # Section 3
    ("Section_3_Overview", "Section 3: Understanding Abusive Relationships", 153, 153),
    ("Chapter_09", "Chapter 9: Powerless, Forgiveness, Bitterness", 155, 171),
    ("Chapter_10", "Chapter 10: Types of Abuse, Cycles, Safety, Legal", 173, 209),
    ("Section_3_Summary", "Section Three Summary", 211, 212),
    # Section 4
    ("Section_4_Overview", "Section 4: Build Your Self-Esteem", 213, 213),
    ("Chapter_11", "Chapter 11: Self-esteem Defined", 215, 225),
    ("Chapter_12", "Chapter 12: Self-esteem: What erodes? How to enhance?", 227, 245),
    ("Section_4_Summary", "Section Four Summary", 246, 247),
    # Section 5
    ("Section_5_Overview", "Section 5: Redefine Your Life", 249, 249),
    ("Chapter_13", "Chapter 13: Seven Ingredients to Perfection, #1 God, #2 Body", 251, 273),
    ("Chapter_14", "Chapter 14: Seven Ingredients of Perfection, #3 Soul, #4 Mind", 275, 293),
    ("Chapter_15", "Chapter 15: Seven Ingredients, #5 Words, #6 Lessons, #7 Relationships", 295, 311),
    ("Section_5_Summary", "Section Five Summary", 313, 315),
    # End Section
    ("Wrap_Up", "Wrap Up", 317, 317),
    ("Action_Plan", "Action Plan", 319, 320),
]

BIBLE_BOOKS_PATTERN = (
    r"(?:(?:1|2|3|I|II|III)\s*)?"
    r"(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|"
    r"Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|"
    r"Ecclesiastes|Song of Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|"
    r"Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|"
    r"Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|"
    r"Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|"
    r"Philemon|Hebrews|James|Peter|Jude|Revelation)"
)

SCRIPTURE_CITE_REGEX = re.compile(
    rf"^[-–—☐\s]*({BIBLE_BOOKS_PATTERN}\s+\d+:\s*\d+(?:[-–—,\s]+\d+)*(?:\s*\([A-Za-z\s]+\))?)\.?$",
    re.IGNORECASE,
)

INLINE_SCRIPTURE_CITE_REGEX = re.compile(
    rf"(.*?)[\s]*[-–—]+\s*({BIBLE_BOOKS_PATTERN}\s+\d+:\s*\d+(?:[-–—,\s]+\d+)*(?:\s*\([A-Za-z\s]+\))?)\.?$",
    re.IGNORECASE | re.DOTALL,
)

def clean_encoding(text: str) -> str:
    text = re.sub(r"-\xad[\u2010-\u2015-]\s*", "-", text)
    text = re.sub(r"-\s+(?=[a-z])", "-", text)
    text = text.replace("\xad", "")
    text = text.replace("\xa0", " ")
    text = re.sub(r"[☐ü✔]", "", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    return text.strip()

# Checks if a line of text is likely to be a running header or page number based on its content and position on the page.
def is_running_header_or_page_num(line: str, y0: float, y1: float) -> bool:
    clean = clean_encoding(line)
    if not clean:
        return True

    if re.match(r"^\.?(\d{1,3}|[ivxlcdm]+)\.?$", clean, re.IGNORECASE):
        return True

    header_patterns = [
        r"^STRONGER THAN ESPRESSO$",
        r"^Participant Guide$",
        r"^STRONGER THAN ESPRESSO\s+Participant Guide$",
        r"^Continued on next page\.?$",
        r"^Continued on\.\.\.$",
        r"^Notes:?$",
        r"^Section (One|Two|Three|Four|Five|\d+)$",
    ]
    for pat in header_patterns:
        if re.match(pat, clean, re.IGNORECASE):
            return True

    if y0 < 145:
        if re.match(r"^(Chapter \d+|Section \d+|Overview|Introduction|Section .* Summary).*", clean, re.IGNORECASE):
            return True
        if y0 < 95:
            return True

    if y1 > 715:
        return True

    return False

# Used to classify the type of icon based on its average RGB color values. Returns a Markdown image link for the corresponding icon. It's pretty cool.
def classify_icon(doc: pymupdf.Document, xref: int) -> str:
    try:
        pix = pymupdf.Pixmap(doc, xref)
        if pix.n >= 3:
            samples = pix.samples
            step = pix.n
            r_total = sum(samples[i] for i in range(0, len(samples), step))
            g_total = sum(samples[i + 1] for i in range(0, len(samples), step))
            b_total = sum(samples[i + 2] for i in range(0, len(samples), step))
            count = len(samples) // step
            r_avg, g_avg, b_avg = r_total / count, g_total / count, b_total / count

            if r_avg > 190 and b_avg > 150 and (r_avg - g_avg) > 20:
                return f"![Scripture Reference]({REL_PUBLIC_PATH}/pink_heart_mug.png)"
            if abs(r_avg - b_avg) < 25:
                return f"![Testimonial Quote]({REL_PUBLIC_PATH}/broken_mug.png)"
            if (r_avg - b_avg) >= 25:
                return f"![Learning Activity]({REL_PUBLIC_PATH}/two_hands_mug.png)"
    except Exception:
        pass
    return f"![Learning Activity]({REL_PUBLIC_PATH}/two_hands_mug.png)"

# Cleans up a raw scripture quote by removing leading numbers, extra spaces, and unwanted characters.
def clean_scripture_quote_text(raw_quote: str) -> str:
    cleaned = re.sub(r"^[0-9\s]+(?=[“\"'‘])", "", raw_quote.strip())
    cleaned = cleaned.strip("“”\"'‘’ ")
    cleaned = re.sub(r"(?:^|(?<=[\s\.!?;:,—“\"']))\d{1,2}\s+(?=[A-Za-z“\"'\[\(])", " ", cleaned)
    cleaned = re.sub(r"(?:^|(?<=[\s\.!?;:,—“\"']))\d{1,2}(?=[A-Z“\"'\[\(])", " ", cleaned)
    return clean_encoding(cleaned)

# Formats a scripture citation string by cleaning it up and wrapping it in Markdown bold formatting.
def format_citation_string(cite_str: str) -> str:
    cite_str = clean_encoding(cite_str)
    cite_str = re.sub(r":\s+", ":", cite_str)
    cite_str = re.sub(r"(\d)\s*[-–]\s*(\d)", r"\1–\2", cite_str)
    return f"**— {cite_str}**"

# Splits inline numbered list items into separate lines for better readability in Markdown.
def split_inline_numbered_list(text: str) -> str:
    """Put inline numbered list items on separate lines."""
    if "1." in text and "2." in text:
        text = re.sub(r"(?<!^)\s+(?=\d{1,2}\.\s+[A-Z“\"'])", "\n", text)
    return text

# Formats a body paragraph by cleaning the text, handling special cases like scripture citations, quotes, and bullet points, and returning the formatted Markdown string.
def format_body_paragraph(text: str, current_icon: str) -> str:
    text = clean_encoding(text)
    if not text:
        return ""

    text = re.sub(
        r"(?:https?://)?(?:www\.)?strongerthanespps?resso\.com",
        "[Stronger Women](https://www.strongerwomen.com)",
        text,
        flags=re.IGNORECASE,
    )

    if ("9-1-1" in text or "911" in text) and ("1-800-799-7233" in text or "shelter" in text.lower()):
        text = text.replace("9-1-1", "911").replace("1-800-799-7233", "**1-800-799-7233**")
        sentences = re.split(r"(?<=[.!])\s+", text)
        if sentences:
            sentences[0] = f"**{sentences[0]}**"
        return "> " + "\n> ".join(sentences)

    cite_match = SCRIPTURE_CITE_REGEX.match(text)
    if cite_match:
        return format_citation_string(cite_match.group(1))

    inline_match = INLINE_SCRIPTURE_CITE_REGEX.match(text)
    if inline_match and any(q in inline_match.group(1) for q in ('"', '“', '”', "'")):
        raw_head = inline_match.group(1).strip()
        cite_part = format_citation_string(inline_match.group(2))
        # Check if raw_head has unquoted intro text before the opening quote mark
        q_pos = re.search(r"[“\"']", raw_head)
        if q_pos and q_pos.start() > 5:
            intro_txt = clean_encoding(raw_head[:q_pos.start()])
            quote_part = clean_scripture_quote_text(raw_head[q_pos.start():])
            return f'{intro_txt}\n\n> *“{quote_part}”*  \n{cite_part}'
        quote_part = clean_scripture_quote_text(raw_head)
        return f'> *“{quote_part}”*  \n{cite_part}'

    if re.match(r"^[-–—]?\s*(Brooke Jones|Author[, ]+Unknown|Alice Walker)", text):
        clean_attr = re.sub(r"^[-–—]\s*", "", text)
        return f"— {clean_attr}"

    # Check if paragraph contains an unquoted intro sentence followed by a quoted verse
    q_split = re.match(r"^([^“\"']{10,}?)\s+(\d{0,2}[“\"'].*[”\"']\.?)$", text)
    if q_split:
        intro_part = clean_encoding(q_split.group(1))
        quote_part = clean_scripture_quote_text(q_split.group(2))
        return f'{intro_part}\n\n> *“{quote_part}”*'

    has_opening_quote = bool(re.match(r"^\d{0,2}[“\"'‘]", text))
    has_closing_quote = text.endswith(("”", '"', "’", "'"))
    if (has_opening_quote and has_closing_quote) or (
        ("broken_mug.png" in (current_icon or "") or "pink_heart_mug.png" in (current_icon or ""))
        and has_opening_quote
    ):
        inner = clean_scripture_quote_text(text)
        return f'> *“{inner}”*'

    return split_inline_numbered_list(text)

# Formats a block of text by checking for bullet points and handling them appropriately or formatting it as a regular paragraph if no bullets are present.
def format_text_block(valid_lines: list, current_icon: str) -> str:
    if not valid_lines:
        return ""

    has_bullets = any(line.lstrip().startswith(('•', '-', '*')) for line in valid_lines)

    if has_bullets:
        bullet_items = []
        current_text = ""
        for line in valid_lines:
            line = line.strip()
            if not line:
                continue
            if line.startswith(('•', '-', '*')):
                if current_text:
                    bullet_items.append(current_text)
                current_text = re.sub(r"^[•\-\*]\s*", "", line)
            else:
                if current_text:
                    current_text += " " + line
                else:
                    current_text = line
        if current_text:
            bullet_items.append(current_text)

        formatted = []
        for idx, item in enumerate(bullet_items):
            b_str = f"• {item}"
            if idx < len(bullet_items) - 1:
                formatted.append(f"{b_str}\\")
            else:
                formatted.append(b_str)
        return "\n".join(formatted)
    else:
        joined = " ".join(valid_lines)
        return format_body_paragraph(joined, current_icon)

# Extracts the text from a table cell in a PDF page, preserving spaces between words.
def extract_table_cell_text(page: pymupdf.Page, cell_rect) -> str:
    """Read a table cell without losing spaces between words."""
    if not cell_rect:
        return ""
    words = cast(list[tuple[Any, ...]], page.get_text("words", clip=cell_rect))
    if not words:
        return ""
    words.sort(key=lambda w: (round(w[1] / 4), w[0]))
    return clean_encoding(" ".join(w[4] for w in words))

# Extracts all tables from a PDF page and converts them into Markdown format, also filters  out empty columns and rows, and handling special cases for scripture tables.
def extract_markdown_tables(page: pymupdf.Page) -> list:
    extracted = []
    try:
        tables = page.find_tables() or []
        for tab in tables:
            data = tab.extract()
            if not data or len(data) < 2:
                continue

            rebuilt_rows = []
            for row in tab.rows:
                row_cells = []
                for c_rect in row.cells:
                    row_cells.append(extract_table_cell_text(page, c_rect))
                rebuilt_rows.append(row_cells)

            num_cols = len(rebuilt_rows[0]) if rebuilt_rows else 0
            non_empty_cols = [
                c for c in range(num_cols)
                if any(r[c].strip() for r in rebuilt_rows if c < len(r))
            ]
            if not non_empty_cols:
                continue

            filtered_rows = [
                [r[c] for c in non_empty_cols if c < len(r)]
                for r in rebuilt_rows
            ]

            headers = filtered_rows[0]
            header_joined = " ".join(headers).lower()
            is_scripture_table = "scripture" in header_joined and "objective" in header_joined

            cleaned_rows = []
            for row in filtered_rows[1:]:
                if is_scripture_table and len(row) > 1:
                    row[1] = re.sub(r"\s*[-–]\s*", " — ", row[1])
                cleaned_rows.append(row)

            if not cleaned_rows:
                continue

            col_count = len(headers)
            md_lines = [
                "| " + " | ".join(headers) + " |",
                "|" + "|".join(["-" * max(len(h) + 2, 6) for h in headers]) + "|",
            ]
            for r in cleaned_rows:
                padded = (r + [""] * col_count)[:col_count]
                if not any(cell.strip() for cell in padded):
                    padded = ["&nbsp;<br>&nbsp;" for _ in padded]
                md_lines.append("| " + " | ".join(padded) + " |")

            extracted.append((tab.bbox[1], tab.bbox[3], "\n".join(md_lines)))
    except Exception:
        pass
    return extracted

# Does some postprocessing on the list of makrdown blocks for a section handling special cases like quotes and bullet points and returns the final markdowd string for the section.
def post_process_section_markdown(blocks: list) -> str:
    output_lines = []
    i = 0
    while i < len(blocks):
        block = blocks[i].strip()
        if not block:
            i += 1
            continue

        if (block.startswith("**—") or block.startswith("— ")) and output_lines:
            prev = output_lines.pop()
            if not prev.startswith("> "):
                q_pos = re.search(r"[“\"']", prev)
                if q_pos and q_pos.start() > 5:
                    intro = clean_encoding(prev[:q_pos.start()])
                    q_body = clean_scripture_quote_text(prev[q_pos.start():])
                    output_lines.append(intro)
                    prev = f'> *“{q_body}”*'
                else:
                    cleaned_prev = clean_scripture_quote_text(prev)
                    prev = f'> *“{cleaned_prev}”*'
            output_lines.append(f"{prev}  \n{block}")
            i += 1
            continue

        if block.startswith("•"):
            bullet_group = []
            if output_lines and output_lines[-1].endswith(":") and len(output_lines[-1]) < 65 and not output_lines[-1].startswith("#"):
                lead_in = output_lines.pop()
                bullet_group.append(lead_in)

            while i < len(blocks) and blocks[i].strip().startswith("•"):
                items = [line.rstrip("\\").strip() for line in blocks[i].strip().split("\n") if line.strip()]
                for item in items:
                    if not item.startswith("•"):
                        item = f"• {item}"
                    if len(item.strip("• ").strip()) > 0:
                        bullet_group.append(item)
                i += 1

            if bullet_group:
                formatted_bullets = []
                for idx, b_line in enumerate(bullet_group):
                    b_line = b_line.rstrip("\\")
                    if idx < len(bullet_group) - 1:
                        formatted_bullets.append(f"{b_line}\\")
                    else:
                        formatted_bullets.append(b_line)
                output_lines.append("\n".join(formatted_bullets))
            continue

        output_lines.append(block)
        i += 1

    return "\n\n".join(output_lines).strip() + "\n"


# Main function to convert the PDF to Markdown files, processing each section and handling images, tables, and text formatting.
def convert_pdf_to_markdown(pdf_path: str):
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    os.makedirs(PUBLIC_IMG_DIR, exist_ok=True)

    doc = pymupdf.open(pdf_path)
    print(f"Loaded '{pdf_path}' ({len(doc)} pages). Generating Markdown files...")

    for filename_stem, main_title, start_book_pg, end_book_pg in DOCUMENT_SECTIONS:
        start_idx = start_book_pg + PAGE_OFFSET - 1
        end_idx = end_book_pg + PAGE_OFFSET - 1

        section_blocks = [f"# {main_title}"]
        current_subheading = None
        current_icon = ""

        for page_idx in range(start_idx, min(end_idx + 1, len(doc))):
            page = doc[page_idx]
            page_dict = cast(dict[str, Any], page.get_text("dict"))

            tables = extract_markdown_tables(page)
            table_y_ranges = [(y0, y1) for (y0, y1, _) in tables]

            margin_icons = []
            diagrams = []

            for img_info in page.get_images(full=True):
                xref = img_info[0]
                for r in page.get_image_rects(xref):
                    if r.x0 < 150 and r.width < 65 and r.height < 65:
                        margin_icons.append((r.y0, classify_icon(doc, xref)))
                    elif r.width >= 120 and r.height >= 80:
                        diag_name = f"{filename_stem.lower()}_p{page_idx - PAGE_OFFSET + 1}_fig.png"
                        diag_path = os.path.join(PUBLIC_IMG_DIR, diag_name)
                        if not os.path.exists(diag_path):
                            pix = pymupdf.Pixmap(doc, xref)
                            if pix.n - pix.alpha > 3:
                                pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
                            pix.save(diag_path)
                        diagrams.append((r.y0, f"![Diagram]({REL_PUBLIC_PATH}/{diag_name})"))

            left_blocks = []
            right_events = []

            for b in page_dict["blocks"]:
                if b["type"] != 0:
                    continue
                _, y0, _, y1 = b["bbox"]

                if any((y0 >= ty0 - 4 and y1 <= ty1 + 4) for (ty0, ty1) in table_y_ranges):
                    continue

                left_lines = []
                right_lines = []
                for line in b["lines"]:
                    lx0, ly0, lx1, ly1 = line["bbox"]
                    line_str = clean_encoding("".join(span["text"] for span in line["spans"]))
                    if is_running_header_or_page_num(line_str, ly0, ly1):
                        continue
                    if lx0 < 155 and lx1 < 175:
                        left_lines.append(line_str)
                    elif lx0 < 155 and lx1 >= 175:
                        l_spans = [s["text"] for s in line["spans"] if s["bbox"][0] < 155]
                        r_spans = [s["text"] for s in line["spans"] if s["bbox"][0] >= 155]
                        if l_spans:
                            left_lines.append(clean_encoding("".join(l_spans)))
                        if r_spans:
                            right_lines.append(clean_encoding("".join(r_spans)))
                    else:
                        right_lines.append(line_str)

                if left_lines:
                    l_text = clean_encoding(" ".join(left_lines))
                    if l_text:
                        left_blocks.append((y0, l_text))
                if right_lines:
                    right_events.append((y0, "text", right_lines))

            for ty0, _, tab_md in tables:
                if tab_md:
                    right_events.append((ty0, "table", tab_md))
            for dy0, diag_md in diagrams:
                right_events.append((dy0, "diagram", diag_md))

            left_blocks.sort(key=lambda item: item[0])
            right_events.sort(key=lambda item: item[0])

            processed_left = []
            for idx, (ly0, ltext) in enumerate(left_blocks):
                next_ly0 = left_blocks[idx + 1][0] if idx + 1 < len(left_blocks) else 9999
                section_icons = [
                    icon_md for (iy0, icon_md) in margin_icons if (ly0 - 12) <= iy0 < (next_ly0 + 12)
                ]
                chosen_icon = ""
                if section_icons:
                    for preferred in ("pink_heart_mug.png", "broken_mug.png", "two_hands_mug.png"):
                        match = next((ic for ic in section_icons if preferred in ic), None)
                        if match:
                            chosen_icon = match
                            break
                processed_left.append((ly0, ltext, chosen_icon))

            l_ptr = 0
            for ry0, rtype, rcontent in right_events:
                while l_ptr < len(processed_left) and processed_left[l_ptr][0] <= ry0 + 20:
                    _, raw_heading, chosen_icon = processed_left[l_ptr]
                    l_ptr += 1

                    base_heading = re.sub(r"\s*\(continued\)\s*$", "", raw_heading, flags=re.IGNORECASE).strip()
                    is_continued = "(continued)" in raw_heading.lower() or (
                        current_subheading and base_heading.lower() == current_subheading.lower()
                    )

                    if is_continued:
                        if chosen_icon and not current_icon:
                            current_icon = chosen_icon
                        continue

                    current_subheading = base_heading
                    current_icon = chosen_icon

                    heading_line = f"### {base_heading}" + (f" {chosen_icon}" if chosen_icon else "")
                    section_blocks.append(heading_line)

                if rtype in ("table", "diagram"):
                    section_blocks.append(rcontent)
                else:
                    formatted_block = format_text_block(rcontent, current_icon)
                    if formatted_block:
                        section_blocks.append(formatted_block)

        final_md = post_process_section_markdown(section_blocks)
        out_file = os.path.join(OUTPUT_DIR, f"{filename_stem}.md")
        with open(out_file, "w", encoding="utf-8") as f:
            f.write(final_md)
        print(f"  -> Saved {out_file} (Book Pages {start_book_pg}–{end_book_pg})")

    doc.close()
    print("\nConversion complete!")

# Run the conversion if this script is executed directly.
if __name__ == "__main__":
    convert_pdf_to_markdown(PDF_PATH)