# import fitz  # PyMuPDF
# from fitz import Document
import re


# PATTERN_TOPIC = r"\d+\s*-?\s§\.\s*(.+?)\n"
PATH_BOOK = "Biologiya9 (1).pdf"


# def get_page_of_pdf(pdf_path: str, page_num: int) -> str:
#     doc = fitz.open(pdf_path)
#     page = doc[page_num]
#     text = page.get_text()
#     return text


# def get_pages_of_pdf(pdf_path: str, start_page: int, end_page: int) -> str:
#     result = ""
#     for i in range(start_page, end_page):
#         result += get_page_of_pdf(pdf_path, i)
#     return result


# def find_patterns(path: str, max_page: int) -> list[dict[str, any]]:
#     start_page = 0
#     end_page = 0
#     found_title: str = ""
#     found_titles = []
#     doc = fitz.open(path)
#     for i in range(max_page):
#         page = doc[i]
#         text = page.get_text("text", sort=True)
#         match = re.search(PATTERN_TOPIC, text)
#         if match:
#             new_title = match.group()
#             if found_title:
#                 end_page = i
#                 title = {
#                     "name": found_title,
#                     "start_page": start_page,
#                     "end_page": end_page
#                     }
#                 # print(title)
#                 found_titles.append(title)
#             found_title = new_title
#             start_page = i+1
        

#     if found_title:
#         end_page = max_page - 1
#         title = {
#             "name": found_title,
#             "start_page": start_page,
#             "end_page": end_page,
#             }
#         found_titles.append(title)

#     return found_titles

# def get_contents(path: str, found_titles: list[dict]):
#     content = ""
#     doc: Document = fitz.open(path)
#     start_index_content = -1
#     end_index_content = -1

#     for i, title in enumerate(found_titles):
#         title_name = title["name"]
#         start_page = title["start_page"]
#         end_page = title["end_page"]
#         if i != len(found_titles)-1:
#             next_title_name = found_titles[i+1]["name"]
#         else:
#             next_title_name = None

#         for j in range(start_page-1, end_page+1):
#             page = doc[j]
#             text: str = page.get_text("text", sort=True)
#             content += text

#         start_index_content = content.index(title_name) + len(title_name)
#         if not next_title_name:
#             end_index_content = len(content)
#         else:
#             end_index_content = content.index(next_title_name)

#         content = content[start_index_content : end_index_content]

#         title.update({"content": content})

#     return found_titles
    

    
    



# if __name__ == "__main__":
#     doc = fitz.open(PATH_BOOK)
#     # print(len(doc))
#     found_titles = find_patterns(PATH_BOOK, len(doc)-5)
#     # print(found_titles)
#     contents = get_contents(PATH_BOOK, found_titles)
#     print(contents)

#-------------------------------------------------------------------------------------
    
         
        
        


            
import fitz  # Твой старый добрый PyMuPDF
from unstructured.partition.pdf import partition_pdf
from unstructured.staging.base import elements_to_json
from unstructured.documents.elements import Element


# 1. УКАЗЫВАЕМ ПУТЬ К TESSERACT
# Импортируем враппер тессеракта из unstructured
import unstructured_pytesseract
# Вставь сюда СВОЙ путь, куда установился Tesseract (обычно это этот путь)
# Буква r перед строкой обязательна, чтобы слэши читались правильно в Windows
unstructured_pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

# 2. ФУНКЦИЯ ДЛЯ ВЫРЕЗАНИЯ СТРАНИЦ
def create_test_pdf(input_pdf: str, output_pdf: str, start_page: int, end_page: int):
    """Вырезает нужные страницы и сохраняет во временный файл"""
    doc = fitz.open(input_pdf)
    test_doc = fitz.open()  # Создаем пустой PDF
    
    # Вставляем страницы (индексы начинаются с 0)
    test_doc.insert_pdf(doc, from_page=start_page, to_page=end_page)
    test_doc.save(output_pdf)
    
    test_doc.close()
    doc.close()
    print(f"Тестовый файл {output_pdf} создан (страницы {start_page}-{end_page}).")


def merge_broken_text_blocks(elements: list[Element]) -> list[Element]:
    """
    Склеивает разорванные нейросетью блоки текста.
    """
    if not elements:
        return []

    merged_elements = []
    
    for current_el in elements:
        # Пропускаем колонтитулы
        if current_el.category in ["Header", "Footer"]:
            continue
        if current_el.text.strip() in ["http:eduportal.uz"]:
            continue
            
        if not merged_elements:
            merged_elements.append(current_el)
            continue
            
        prev_el = merged_elements[-1]
        
        # Условия для склейки:
        # 1. Если текущий блок - UncategorizedText или NarrativeText
        # 2. И предыдущий блок тоже был NarrativeText/Title
        # 3. И на той же странице
        same_page = getattr(prev_el.metadata, 'page_number', None) == getattr(current_el.metadata, 'page_number', None)
        
        if same_page and prev_el.category in ["NarrativeText"] and current_el.category in ["UncategorizedText", "NarrativeText"]:
            
            prev_text = prev_el.text.strip()
            
            # Если предыдущий текст НЕ заканчивается на точку, восклицательный или вопросительный знак,
            # ИЛИ текущий блок состоит всего из пару слов (как "o‘rganadi.")
            is_prev_incomplete = not prev_text.endswith(('.', '!', '?', ':'))
            is_current_short = len(current_el.text.strip().split()) <= 3
            
            if is_prev_incomplete or (current_el.category == "UncategorizedText" and is_current_short):
                # Склеиваем текст!
                # Если предыдущий текст заканчивается на дефис (перенос слова), убираем дефис и склеиваем без пробела
                if prev_text.endswith('-'):
                    prev_el.text = prev_text[:-1] + current_el.text.strip()
                else:
                    prev_el.text = prev_text + " " + current_el.text.strip()
                
                # Обновляем координаты предыдущего элемента, чтобы они охватывали и новый кусок
                continue
                
        # Если склейка не нужна, добавляем элемент как обычно
        merged_elements.append(current_el)
        
    return merged_elements
            

def get_elements_from_pdf(path: str, start_page: int, end_page: int, strategy: str = "hi_res", infer_table_structure: bool = False, languages: list[str] = ["uzb"], hi_res_model_name: str = "yolox"):
    edited_pdf = "edited.pdf"
    create_test_pdf(path, edited_pdf, start_page, end_page)
    elements = partition_pdf(
        filename=edited_pdf,
        strategy=strategy,
        hi_res_model_name=hi_res_model_name,
        infer_table_structure=infer_table_structure,
        languages=languages,  # Или ["uzb_cyrl"], если книга на кириллице
    )

    return elements

if __name__ == "__main__":
    ORIGINAL_BOOK = "Biologiya9.pdf"
    TEST_BOOK = "test_book.pdf"
    
    # Вырезаем с 10 по 12 страницу для быстрого теста
    create_test_pdf(ORIGINAL_BOOK, TEST_BOOK, 0, 12)
    
    print("Начинаю ИИ-анализ (это займет немного времени)...")
    
    elements = get_elements_from_pdf(ORIGINAL_BOOK)
    merged_elements = merge_broken_text_blocks(elements)
    
    elements_to_json(elements, filename="parsed_book.json", indent=4)

    # 4. ВЫВОДИМ РЕЗУЛЬТАТ
    for element in merged_elements:

        if element.category in ["Image", "UncategorizedText", "NarrativeText"] and element.text:
        
            text_clean = element.text.strip()
            
            # Регулярное выражение: проверяем, начинается ли текст с цифры и знака § (с пробелом или без)
            # Например: "1 §.", "12§", "2-§"
            is_title = re.match(r"^\d+[\s\-]*§", text_clean)
            
            # Также можно добавить проверку на слово BOB (Глава) или Mavzu (Тема)
            is_chapter = re.match(r"^\d+[\s\-]*(BOB|Mavzu)", text_clean, re.IGNORECASE)
            
            if is_title or is_chapter:
                # Принудительно меняем категорию на Заголовок!
                element.category = "Title"
                print(f"[ИСПРАВЛЕНО]: Восстановлен заголовок -> {text_clean}")

        if element.category == "Title":
            print(f"\n[ЗАГОЛОВОК]: {element.text}")
        elif element.category == "NarrativeText":
            # Выводим первые 80 символов параграфа, чтобы не засорять консоль
            print(f"[Текст]: {element.text[:150]} ... {element.text[150+200:]}")
        elif element.category == "UncategorizedText":
            print(f"[UncategorizedText]: {element.text}")


