"""
SUVARNA ERP - Master Documentation & DOCX Generator
Combines all 6 comprehensive technical sections, writes the full Markdown document,
and builds the styled Microsoft Word (.docx) document.
"""

import os
import re
import sys
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

# Import section contents
from doc_sections.part1_intro_and_modules import CONTENT as PART1
from doc_sections.part2_frontend_backend_db import CONTENT as PART2
from doc_sections.part3_api_and_tech_stack import CONTENT as PART3
from doc_sections.part4_security_finance_arch import CONTENT as PART4
from doc_sections.part5_ai_testing_perf_business import CONTENT as PART5
from doc_sections.part6_conclusions_mapping_refs import CONTENT as PART6

def set_cell_background(cell, fill_hex):
    """Sets the background color of a table cell."""
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tc_pr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    """Sets internal padding/margins for a table cell."""
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tc_pr.append(tc_mar)

def set_table_borders(table, color="D1D5DB", sz="4", val="single"):
    """Sets clean subtle borders for a docx table."""
    tbl_pr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="none"/>'
        f'<w:left w:val="none"/>'
        f'<w:right w:val="none"/>'
        f'</w:tblBorders>'
    )
    tbl_pr.append(borders)

def build_docx_from_markdown(md_text, output_docx_path):
    """Parses markdown text and builds a professional Microsoft Word document."""
    doc = Document()
    
    # Configure page setup (1-inch margins)
    for section in doc.sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)
    
    # Set Normal Style font
    style_normal = doc.styles['Normal']
    font = style_normal.font
    font.name = 'Calibri'
    font.size = Pt(10.5)
    font.color.rgb = RGBColor(30, 41, 59) # Slate 800
    
    lines = md_text.split('\n')
    i = 0
    in_code_block = False
    code_block_lines = []
    
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        
        # Check for code blocks
        if stripped.startswith('```'):
            if in_code_block:
                # Flush code block
                in_code_block = False
                code_text = '\n'.join(code_block_lines)
                code_p = doc.add_paragraph()
                code_p.paragraph_format.left_indent = Inches(0.2)
                code_p.paragraph_format.space_before = Pt(4)
                code_p.paragraph_format.space_after = Pt(4)
                code_run = code_p.add_run(code_text)
                code_run.font.name = 'Consolas'
                code_run.font.size = Pt(9.0)
                code_run.font.color.rgb = RGBColor(15, 23, 42)
                code_block_lines = []
            else:
                in_code_block = True
                code_block_lines = []
            i += 1
            continue
            
        if in_code_block:
            code_block_lines.append(line)
            i += 1
            continue
            
        # Check for Markdown tables
        if stripped.startswith('|') and stripped.endswith('|'):
            # Collect all table lines
            table_lines = []
            while i < len(lines) and lines[i].strip().startswith('|') and lines[i].strip().endswith('|'):
                table_lines.append(lines[i].strip())
                i += 1
                
            # Filter out divider lines (e.g. |---|:---:|---|)
            parsed_rows = []
            for tl in table_lines:
                cells = [c.strip() for c in tl.split('|')[1:-1]]
                # Check if divider row
                if all(re.match(r'^:?-+:?$', c) for c in cells if c):
                    continue
                parsed_rows.append(cells)
                
            if parsed_rows:
                num_cols = max(len(r) for r in parsed_rows)
                tbl = doc.add_table(rows=len(parsed_rows), cols=num_cols)
                tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
                set_table_borders(tbl, color="CBD5E1")
                
                for r_idx, row in enumerate(parsed_rows):
                    for c_idx, cell_text in enumerate(row):
                        if c_idx < num_cols:
                            cell = tbl.cell(r_idx, c_idx)
                            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
                            set_cell_margins(cell, top=80, bottom=80, left=120, right=120)
                            
                            p = cell.paragraphs[0]
                            p.paragraph_format.space_before = Pt(2)
                            p.paragraph_format.space_after = Pt(2)
                            p.paragraph_format.line_spacing = 1.05
                            
                            # Clean markdown bold/italic in cell text
                            clean_text = cell_text.replace('<br>', '\n').replace('&nbsp;', ' ')
                            # Format header vs data
                            if r_idx == 0:
                                set_cell_background(cell, "1E293B") # Navy
                                run = p.add_run(clean_text)
                                run.font.name = 'Calibri'
                                run.font.size = Pt(9.5)
                                run.font.bold = True
                                run.font.color.rgb = RGBColor(255, 255, 255)
                            else:
                                if r_idx % 2 == 1:
                                    set_cell_background(cell, "F8FAFC") # Soft Slate
                                else:
                                    set_cell_background(cell, "FFFFFF")
                                run = p.add_run(clean_text)
                                run.font.name = 'Calibri'
                                run.font.size = Pt(9.0)
                                run.font.color.rgb = RGBColor(30, 41, 59)
                doc.add_paragraph() # Spacing after table
            continue
            
        # Check headings
        if stripped.startswith('# '):
            h = doc.add_heading(stripped[2:], level=1)
            h.paragraph_format.space_before = Pt(14)
            h.paragraph_format.space_after = Pt(6)
            for r in h.runs:
                r.font.name = 'Calibri'
                r.font.size = Pt(18)
                r.font.bold = True
                r.font.color.rgb = RGBColor(15, 23, 42) # Slate 900
        elif stripped.startswith('## '):
            h = doc.add_heading(stripped[3:], level=2)
            h.paragraph_format.space_before = Pt(12)
            h.paragraph_format.space_after = Pt(4)
            for r in h.runs:
                r.font.name = 'Calibri'
                r.font.size = Pt(14)
                r.font.bold = True
                r.font.color.rgb = RGBColor(217, 119, 6) # Amber 600
        elif stripped.startswith('### '):
            h = doc.add_heading(stripped[4:], level=3)
            h.paragraph_format.space_before = Pt(8)
            h.paragraph_format.space_after = Pt(2)
            for r in h.runs:
                r.font.name = 'Calibri'
                r.font.size = Pt(12)
                r.font.bold = True
                r.font.color.rgb = RGBColor(51, 65, 85) # Slate 700
        elif stripped.startswith('#### '):
            h = doc.add_heading(stripped[5:], level=4)
            h.paragraph_format.space_before = Pt(6)
            h.paragraph_format.space_after = Pt(2)
            for r in h.runs:
                r.font.name = 'Calibri'
                r.font.size = Pt(11)
                r.font.bold = True
                r.font.color.rgb = RGBColor(71, 85, 105)
        elif stripped.startswith('- ') or stripped.startswith('* '):
            p = doc.add_paragraph(style='List Bullet')
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.15
            run = p.add_run(stripped[2:])
            run.font.name = 'Calibri'
            run.font.size = Pt(10.0)
        elif re.match(r'^\d+\.\s', stripped):
            item_text = re.sub(r'^\d+\.\s', '', stripped)
            p = doc.add_paragraph(style='List Number')
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.15
            run = p.add_run(item_text)
            run.font.name = 'Calibri'
            run.font.size = Pt(10.0)
        elif stripped.startswith('> '):
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.25)
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.space_after = Pt(4)
            run = p.add_run(stripped[2:])
            run.font.name = 'Calibri'
            run.font.size = Pt(10.0)
            run.font.italic = True
            run.font.color.rgb = RGBColor(180, 83, 9) # Amber 700
        elif stripped == '---':
            # Separator
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(6)
            run = p.add_run('_________________________________________________________________________________')
            run.font.size = Pt(8)
            run.font.color.rgb = RGBColor(203, 213, 225)
        elif stripped:
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(3)
            p.paragraph_format.line_spacing = 1.15
            run = p.add_run(stripped)
            run.font.name = 'Calibri'
            run.font.size = Pt(10.5)
            run.font.color.rgb = RGBColor(30, 41, 59)
            
        i += 1
        
    doc.save(output_docx_path)
    print(f"Successfully generated DOCX document at: {output_docx_path}")

def main():
    workspace_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    
    # Target file paths
    docs_dir = os.path.join(workspace_root, "docs")
    os.makedirs(docs_dir, exist_ok=True)
    md_filename = "TECHNICAL_CASE_STUDY.md"
    docx_filename = "SUVARNA_ERP_COMPLETE_TECHNICAL_DOCUMENTATION_AND_CASE_STUDY.docx"
    
    output_md_path = os.path.join(docs_dir, md_filename)
    output_docx_path = os.path.join(workspace_root, docx_filename)
    
    print("Assembling comprehensive documentation from all 6 parts...")
    full_markdown = "\n\n".join([
        PART1,
        PART2,
        PART3,
        PART4,
        PART5,
        PART6
    ])
    
    # 1. Write Markdown file
    print(f"Writing Markdown file to: {output_md_path}")
    with open(output_md_path, "w", encoding="utf-8") as f:
        f.write(full_markdown)
    
    md_size_kb = os.path.getsize(output_md_path) / 1024
    print(f"Markdown file written successfully ({md_size_kb:.2f} KB, {len(full_markdown.splitlines())} lines).")
    
    # 2. Build DOCX file
    print(f"Building Microsoft Word document (.docx) to: {output_docx_path}")
    build_docx_from_markdown(full_markdown, output_docx_path)
    
    docx_size_kb = os.path.getsize(output_docx_path) / 1024
    print(f"Word document generated successfully ({docx_size_kb:.2f} KB).")
    print("All tasks completed successfully!")

if __name__ == "__main__":
    main()
