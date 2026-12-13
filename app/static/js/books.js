(() => {

const libraryShelf = document.getElementById("libraryShelf");
const libraryStatus = document.getElementById("libraryStatus");
const myShelf = document.getElementById("myShelf");
const isAdmin = libraryShelf?.dataset.isAdmin === "true";
const objectUrls = [];
let pollTimer = null;

const PLUS_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const TRASH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg>';

// ------------------------------------------------------------ rendering

function bookCard({ href, title, author, coverUrl, state, stateFailed, onRemove }) {
    const card = document.createElement(href ? "a" : "div");
    card.className = "book";
    if (href) card.href = href;

    const cover = document.createElement("div");
    cover.className = "book-cover";
    cover.setAttribute("data-i18n-ignore", "");
    const plain = () => {
        cover.classList.add("book-cover-plain");
        cover.textContent = title;
        const small = document.createElement("small");
        small.textContent = author;
        cover.appendChild(small);
    };
    if (coverUrl) {
        const img = document.createElement("img");
        img.src = coverUrl;
        img.alt = "";
        img.loading = "lazy";
        img.onerror = () => { img.remove(); plain(); };
        cover.appendChild(img);
    } else {
        plain();
    }

    if (state) {
        const badge = document.createElement("span");
        badge.className = `book-state${stateFailed ? " book-state-failed" : ""}`;
        if (!stateFailed) badge.innerHTML = '<span class="spinner" aria-hidden="true"></span>';
        badge.append(document.createTextNode(state));
        cover.appendChild(badge);
    }

    const text = document.createElement("div");
    const h3 = document.createElement("h3");
    h3.className = "book-title";
    h3.textContent = title;
    h3.setAttribute("data-i18n-ignore", "");
    const by = document.createElement("p");
    by.className = "book-author";
    by.textContent = author;
    by.setAttribute("data-i18n-ignore", "");
    text.append(h3, by);
    card.append(cover, text);

    if (onRemove) {
        const wrap = document.createElement("div");
        wrap.style.position = "relative";
        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "icon-btn book-remove";
        removeBtn.innerHTML = TRASH_ICON;
        removeBtn.title = "Удалить книгу";
        removeBtn.setAttribute("aria-label", "Удалить книгу");
        removeBtn.addEventListener("click", (event) => {
            event.preventDefault();
            onRemove();
        });
        wrap.append(card, removeBtn);
        return wrap;
    }
    return card;
}

function addTile(label, hint) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "book-add";
    button.innerHTML = `<span class="book-add-cover">${PLUS_ICON}</span>`;
    const text = document.createElement("div");
    const h3 = document.createElement("h3");
    h3.className = "book-title";
    h3.textContent = label;
    const p = document.createElement("p");
    p.className = "book-author";
    p.textContent = hint;
    text.append(h3, p);
    button.appendChild(text);
    button.addEventListener("click", openAddBook);
    return button;
}

async function loadLibrary() {
    if (!libraryShelf) return;
    try {
        const response = await window.fetchWithAuthRedirect("/book/all", { headers: { Accept: "application/json" } });
        const data = await window.readJson(response);
        if (!response.ok) throw new Error();
        const books = data?.books || [];

        libraryShelf.replaceChildren();
        books.forEach((book) => {
            const processing = book.structure_status === "processing";
            const failed = book.structure_status === "failed";
            libraryShelf.appendChild(bookCard({
                href: `/book?book_id=${book.id}`,
                title: book.title,
                author: book.author,
                coverUrl: book.cover_image,
                state: processing ? "Разбивается на темы…" : (failed && isAdmin ? "Темы не найдены" : ""),
                stateFailed: failed,
            }));
        });
        if (isAdmin) libraryShelf.appendChild(addTile("Добавить книгу", "Для всех учеников"));

        libraryStatus.hidden = books.length > 0 || isAdmin;
        libraryStatus.className = "status-box";
        libraryStatus.textContent = "В библиотеке пока нет книг.";

        clearTimeout(pollTimer);
        if (books.some((b) => b.structure_status === "processing")) pollTimer = setTimeout(loadLibrary, 5000);
    } catch (_) {
        libraryStatus.hidden = false;
        libraryStatus.className = "status-box error";
        libraryStatus.textContent = "Не удалось загрузить библиотеку. Обновите страницу.";
    }
}

async function loadMyBooks() {
    if (!myShelf) return;
    objectUrls.splice(0).forEach((url) => URL.revokeObjectURL(url));
    myShelf.replaceChildren();

    let books = [];
    try {
        books = await window.LocalBooks.list();
    } catch (_) {
        // Private mode or storage disabled: the add tile still explains what happens.
    }

    books.forEach((book) => {
        let coverUrl = "";
        if (book.cover) {
            coverUrl = URL.createObjectURL(book.cover);
            objectUrls.push(coverUrl);
        }
        const state = book.status === "processing" ? "Разбивается на темы…"
            : book.status === "failed" ? "Темы не найдены" : "";
        myShelf.appendChild(bookCard({
            href: `/my-books/read?id=${encodeURIComponent(book.id)}`,
            title: book.title,
            author: book.author,
            coverUrl,
            state,
            stateFailed: book.status === "failed",
            onRemove: async () => {
                if (!window.confirm("Удалить эту книгу из браузера?")) return;
                await window.LocalBooks.remove(book.id);
                loadMyBooks();
            },
        }));
    });
    myShelf.appendChild(addTile("Добавить свою книгу", "Только для вас, в этом браузере"));
}

// ------------------------------------------------------------ add book dialog

const overlay = document.getElementById("addBookOverlay");
const form = document.getElementById("addBookForm");
const formError = document.getElementById("addBookError");
const progress = document.getElementById("addBookProgress");
const progressError = document.getElementById("addBookProgressError");
const openLink = document.getElementById("addBookOpen");
const retryBtn = document.getElementById("addBookRetry");
let retryAction = null;
let lastFocus = null;

function openAddBook() {
    lastFocus = document.activeElement;
    form.reset();
    form.hidden = false;
    progress.hidden = true;
    formError.hidden = true;
    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    document.getElementById("bookPdf").focus();
}

function closeAddBook() {
    overlay.classList.remove("active");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    lastFocus?.focus?.();
    loadLibrary();
    loadMyBooks();
}

overlay?.addEventListener("click", (event) => {
    if (event.target === overlay || event.target.closest("[data-close-modal]")) closeAddBook();
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && overlay?.classList.contains("active")) closeAddBook();
});

// Suggest a title from the file name.
document.getElementById("bookPdf")?.addEventListener("change", (event) => {
    const file = event.target.files[0];
    const titleInput = document.getElementById("bookTitle");
    if (file && !titleInput.value.trim()) {
        titleInput.value = file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim();
    }
});

function setStep(name, state, detail) {
    const step = progress.querySelector(`[data-step="${name}"]`);
    step.classList.remove("is-active", "is-done", "is-failed");
    if (state) step.classList.add(`is-${state}`);
    step.querySelector(".job-step-icon").textContent = state === "done" ? "✓" : state === "failed" ? "!" : "";
    if (detail !== undefined) step.querySelector(".job-step-detail").textContent = detail;
}

function startProgress(fileLabel) {
    form.hidden = true;
    progress.hidden = false;
    progressError.hidden = true;
    openLink.hidden = true;
    retryBtn.hidden = true;
    progress.querySelector('[data-step="file"] .job-step-label').textContent = fileLabel;
    setStep("file", "active", "");
    setStep("structure", null, "Обычно это занимает до минуты");
    setStep("done", null, "");
}

function failProgress(step, message, retry) {
    setStep(step, "failed");
    progressError.textContent = message;
    progressError.hidden = false;
    retryAction = retry;
    retryBtn.hidden = !retry;
}

retryBtn?.addEventListener("click", () => retryAction?.());

form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const pdf = document.getElementById("bookPdf").files[0];
    const cover = document.getElementById("bookCoverImage").files[0] || null;
    const title = document.getElementById("bookTitle").value.trim();
    const author = document.getElementById("bookAuthor").value.trim();
    const description = document.getElementById("bookDescription").value.trim();

    const problem = !pdf ? "Выберите PDF-файл книги."
        : (pdf.type && pdf.type !== "application/pdf" && !/\.pdf$/i.test(pdf.name)) ? "Файл книги должен быть в формате PDF."
        : !title ? "Введите название книги."
        : !author ? "Введите автора книги." : "";
    if (problem) {
        formError.textContent = problem;
        formError.hidden = false;
        return;
    }

    if (isAdmin) {
        await uploadToLibrary({ pdf, cover, title, author, description });
    } else {
        await addLocalBook({ pdf, cover, title, author, description });
    }
});

async function uploadToLibrary({ pdf, cover, title, author, description }) {
    startProgress("Загрузка файла на сервер");
    const formData = new FormData();
    formData.append("title", title);
    formData.append("author", author);
    formData.append("description", description);
    formData.append("upload_pdf", pdf);
    if (cover) formData.append("upload_cover_image", cover);

    let bookId;
    try {
        const response = await window.fetchWithAuthRedirect("/book", { method: "POST", headers: { Accept: "application/json" }, body: formData });
        const data = await window.readJson(response);
        if (!response.ok) throw new Error(window.apiErrorMessage(response, data, "Не удалось загрузить книгу."));
        bookId = data.current_book_id;
    } catch (error) {
        failProgress("file", error.message || "Не удалось подключиться к серверу.", () => uploadToLibrary({ pdf, cover, title, author, description }));
        return;
    }

    setStep("file", "done", "");
    openLink.href = `/book?book_id=${bookId}`;
    await waitForServerStructure(bookId);
}

async function waitForServerStructure(bookId) {
    setStep("structure", "active", "Обычно это занимает до минуты");
    retryBtn.hidden = true;
    progressError.hidden = true;

    for (;;) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        if (!overlay.classList.contains("active")) return; // closed: the shelf keeps polling
        let data;
        try {
            const response = await window.fetchWithAuthRedirect(`/book/${bookId}/structure`, { headers: { Accept: "application/json" } });
            data = await window.readJson(response);
            if (!response.ok) continue;
        } catch (_) {
            continue;
        }
        if (data.structure_status === "done") {
            setStep("structure", "done", "");
            setStep("done", "done", `Тем найдено: ${data.topics_count}`);
            openLink.hidden = false;
            openLink.focus();
            return;
        }
        if (data.structure_status === "failed") {
            failProgress("structure", data.structure_error || "Не удалось разбить книгу на темы.", async () => {
                await window.fetchWithAuthRedirect(`/book/${bookId}/structure`, { method: "POST" });
                waitForServerStructure(bookId);
            });
            openLink.hidden = false;
            return;
        }
    }
}

async function addLocalBook({ pdf, cover, title, author, description }) {
    startProgress("Чтение PDF на вашем устройстве");
    const onStep = (step, a, b) => {
        if (step === "saved") openLink.href = `/my-books/read?id=${encodeURIComponent(a)}`;
        if (step === "read" && b) setStep("file", "active", `Страница ${a} из ${b}`);
        if (step === "structure") {
            setStep("file", "done", "");
            setStep("structure", "active");
        }
        if (step === "done") {
            setStep("structure", "done", "");
            setStep("done", "done", `Тем найдено: ${a}`);
        }
    };

    try {
        await window.LocalBooks.add({ title, author, description, cover, pdf }, onStep);
        openLink.hidden = false;
        openLink.focus();
    } catch (error) {
        const failedStep = progress.querySelector('[data-step="structure"]').classList.contains("is-active") ? "structure" : "file";
        failProgress(failedStep, error.message || "Не удалось добавить книгу.", null);
        openLink.hidden = !openLink.getAttribute("href") || openLink.getAttribute("href") === "#";
    }
}

loadLibrary();
loadMyBooks();

})();
