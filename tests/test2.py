from docling.document_converter import DocumentConverter
import json

converter = DocumentConverter()
result = converter.convert("Biologiya9.pdf")
doc = result.document

# Экспорт в markdown (для показа читателю)
md_text = doc.export_to_markdown()
with open("book.md", "w", encoding="utf-8") as f:
    f.write(md_text)

# Экспорт полной структуры в JSON (для вашей БД/навигации)
structured = doc.export_to_dict()
with open("book_structure.json", "w", encoding="utf-8") as f:
    json.dump(structured, f, ensure_ascii=False, indent=2)

# Достать только заголовки с уровнями — то, что вам нужно для оглавления
headings = []
for item, level in doc.iterate_items():
    if item.label == "section_header":
        headings.append({
            "text": item.text,
            "level": item.level,
            "page": item.prov[0].page_no if item.prov else None
        })

print(json.dumps(headings, ensure_ascii=False, indent=2))