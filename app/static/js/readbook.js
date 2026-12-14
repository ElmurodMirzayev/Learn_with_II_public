(() => {

const reader = document.getElementById("reader");
if (!reader) return;

const isLocal = reader.dataset.local === "true";
const isAdmin = reader.dataset.isAdmin === "true";
const params = new URLSearchParams(window.location.search);
const bookId = isLocal ? params.get("id") : reader.dataset.bookId;
const startTopicId = isLocal ? params.get("topic") : reader.dataset.topicId;

const el = (id) => document.getElementById(id);
const statusBox = el("readerStatus");
const asideStatus = el("asideStatus");
const topicList = el("topicList");
const checkBtn = el("checkBtn");

let viewer = null;
let topics = [];
let currentTopic = null;
let localBook = null;

// ------------------------------------------------------------ loading

async function fetchJson(url, options = {}) {
    const response = await window.fetchWithAuthRedirect(url, { ...options, headers: { Accept: "application/json", ...(options.headers || {}) } });
    const data = await window.readJson(response);
    if (!response.ok) {
        const error = new Error(window.apiErrorMessage(response, data, `Ошибка ${response.status}`));
        error.status = response.status;
        throw error;
    }
    return data;
}

function showStatus(text, isError = false) {
    statusBox.hidden = false;
    statusBox.className = `status-box${isError ? " error" : ""}`;
    statusBox.textContent = text;
}

async function init() {
    if (!bookId) {
        showStatus("Книга не выбрана.", true);
        return;
    }

    let book;
    try {
        if (isLocal) {
            localBook = await window.LocalBooks.get(bookId);
            if (!localBook) {
                showStatus("Книга не найдена в этом браузере. Возможно, она была удалена или добавлена на другом устройстве.", true);
                return;
            }
            book = localBook;
        } else {
            book = await fetchJson(`/book/${bookId}`);
        }
    } catch (error) {
        showStatus(error.status === 404 ? "Книга не найдена." : "Не удалось загрузить книгу.", true);
        return;
    }

    el("readerBookTitle").textContent = [book.title, book.author].filter(Boolean).join(", ");
    document.title = `${book.title} — ElVer`;

    viewer = new window.ElverPdf.Viewer({ container: el("pdfPages"), onPageChange: updateCurrentTopic });
    try {
        const source = isLocal ? await localBook.pdf.arrayBuffer() : book.pdf_file;
        await viewer.open(source);
        statusBox.hidden = true;
    } catch (error) {
        console.error(error);
        showStatus("Не удалось открыть PDF.", true);
    }

    await loadTopics(book);
}

async function loadTopics(book) {
    if (isLocal) {
        if (book.status === "done") {
            setTopics(book.topics || []);
        } else {
            asideStatus.textContent = book.status === "failed"
                ? (book.error || "Не удалось разбить книгу на темы.")
                : "Книга ещё не разбита на темы.";
            asideStatus.classList.toggle("error", book.status === "failed");
            el("localRetry").hidden = false;
        }
        return;
    }

    const status = book.structure_status;
    if (isAdmin) updateStructureInfo(status, book.structure_error);

    if (status === "processing") {
        asideStatus.innerHTML = '<span class="spinner" aria-hidden="true"></span> ';
        asideStatus.append("ИИ разбивает книгу на темы. Список появится здесь сам.");
        pollStructure();
        return;
    }

    try {
        const data = await fetchJson(`/book/${bookId}/topic/all`);
        setTopics(data?.topics || []);
        if (!topics.length) {
            asideStatus.textContent = status === "failed" && isAdmin
                ? (book.structure_error || "Не удалось разбить книгу на темы.")
                : "У этой книги пока нет тем.";
            asideStatus.classList.toggle("error", status === "failed" && isAdmin);
        }
    } catch (_) {
        asideStatus.textContent = "Не удалось загрузить темы.";
        asideStatus.classList.add("error");
    }
}

function pollStructure() {
    setTimeout(async () => {
        try {
            const data = await fetchJson(`/book/${bookId}/structure`);
            if (data.structure_status === "processing") {
                pollStructure();
                return;
            }
            const book = await fetchJson(`/book/${bookId}`);
            await loadTopics(book);
        } catch (_) {
            pollStructure();
        }
    }, 4000);
}

// ------------------------------------------------------------ topics

function pagesLabel(topic) {
    return topic.start_page === topic.end_page
        ? `Страница ${topic.start_page}`
        : `Страницы ${topic.start_page}–${topic.end_page}`;
}

function setTopics(list) {
    topics = [...list].sort((a, b) => a.start_page - b.start_page || a.id - b.id);
    topicList.replaceChildren();
    asideStatus.hidden = topics.length > 0;
    asideStatus.classList.remove("error");

    topics.forEach((topic) => {
        const li = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "topic-link";
        button.dataset.topicId = String(topic.id);

        const title = document.createElement("span");
        title.className = "topic-link-title";
        title.textContent = topic.title;
        title.setAttribute("data-i18n-ignore", "");
        const pages = document.createElement("span");
        pages.className = "topic-link-pages";
        pages.textContent = pagesLabel(topic);

        button.append(title, pages);
        button.addEventListener("click", () => {
            viewer?.goToPage(topic.start_page);
            setCurrentTopic(topic);
            closeDrawer();
        });
        li.appendChild(button);
        topicList.appendChild(li);
    });

    checkBtn.disabled = false;

    const start = topics.find((t) => String(t.id) === String(startTopicId));
    if (start) {
        setCurrentTopic(start);
        viewer?.goToPage(start.start_page, "auto");
    } else {
        updateCurrentTopic(viewer?.currentPage || 1);
    }
}

function topicForPage(page) {
    let found = null;
    for (const topic of topics) {
        if (topic.start_page <= page) found = topic;
        else break;
    }
    return found;
}

function updateCurrentTopic(page) {
    if (!topics.length) return;
    const topic = topicForPage(page);
    if (topic && topic !== currentTopic) setCurrentTopic(topic);
}

function setCurrentTopic(topic) {
    currentTopic = topic;
    el("readerTopicTitle").textContent = topic ? topic.title : "";
    topicList.querySelectorAll(".topic-link").forEach((button) => {
        const isCurrent = topic && button.dataset.topicId === String(topic.id);
        button.classList.toggle("is-current", Boolean(isCurrent));
        if (isCurrent) {
            button.setAttribute("aria-current", "true");
            button.scrollIntoView({ block: "nearest" });
        } else {
            button.removeAttribute("aria-current");
        }
    });
}

// ------------------------------------------------------------ zoom and drawer

el("zoomIn").addEventListener("click", () => setZoom(0.1));
el("zoomOut").addEventListener("click", () => setZoom(-0.1));
function setZoom(delta) {
    if (!viewer) return;
    const zoom = viewer.setZoom(viewer.zoom + delta);
    el("zoomLevel").textContent = `${Math.round(zoom * 100)}%`;
}

const aside = el("readerAside");
const drawerOverlay = el("drawerOverlay");
const toggle = el("topicsToggle");
function openDrawer() {
    aside.classList.add("is-open");
    drawerOverlay.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    aside.querySelector(".is-current, .topic-link")?.focus();
}
function closeDrawer() {
    if (!aside.classList.contains("is-open")) return;
    aside.classList.remove("is-open");
    drawerOverlay.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
}
toggle.addEventListener("click", () => (aside.classList.contains("is-open") ? closeDrawer() : openDrawer()));
drawerOverlay.addEventListener("click", closeDrawer);

// ------------------------------------------------------------ check yourself

const overlay = el("checkOverlay");
const steps = { topic: el("stepTopic"), mode: el("stepMode"), test: el("stepTest") };
let chosenTopic = null;

function showStep(name) {
    Object.entries(steps).forEach(([key, node]) => { node.hidden = key !== name; });
    el("checkTopicBox").hidden = name === "topic" || !chosenTopic;
    el("checkTitle").textContent = name === "topic" ? "Выберите тему" : name === "test" ? "Настройте тест" : "Как проверить себя?";
}

function chooseTopic(topic) {
    chosenTopic = topic;
    el("checkTopicName").textContent = topic.title;
    showStep("mode");
    el("modeTest").focus();
}

function openCheck() {
    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    el("checkNoTopics").hidden = topics.length > 0;
    el("amountError").hidden = true;
    if (!topics.length) {
        Object.values(steps).forEach((node) => { node.hidden = true; });
        el("checkTopicBox").hidden = true;
        return;
    }
    chooseTopic(currentTopic || topics[0]);
}

function closeCheck() {
    overlay.classList.remove("active");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    checkBtn.focus();
}

function renderTopicPicker() {
    const picker = el("topicPicker");
    picker.replaceChildren();
    topics.forEach((topic) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `topic-link${topic === chosenTopic ? " is-current" : ""}`;
        const title = document.createElement("span");
        title.className = "topic-link-title";
        title.textContent = topic.title;
        const pages = document.createElement("span");
        pages.className = "topic-link-pages";
        pages.textContent = pagesLabel(topic);
        button.append(title, pages);
        button.addEventListener("click", () => chooseTopic(topic));
        picker.appendChild(button);
    });
    showStep("topic");
    picker.querySelector(".is-current")?.scrollIntoView({ block: "center" });
    picker.querySelector(".is-current, button")?.focus();
}

checkBtn.addEventListener("click", openCheck);
el("changeTopicBtn").addEventListener("click", renderTopicPicker);
el("modeWritten").addEventListener("click", () => {
    window.location.assign(isLocal
        ? `/my-books/written?id=${encodeURIComponent(bookId)}&topic=${chosenTopic.id}`
        : `/book/${bookId}/topic/${chosenTopic.id}/written_quiz`);
});
el("modeTest").addEventListener("click", () => {
    showStep("test");
    el("amountInput").select();
});
el("testBackBtn").addEventListener("click", () => showStep("mode"));
el("startTestBtn").addEventListener("click", () => {
    const amount = Number(el("amountInput").value);
    if (!Number.isInteger(amount) || amount < 1 || amount > 20) {
        el("amountError").textContent = "Введите число от 1 до 20.";
        el("amountError").hidden = false;
        el("amountInput").focus();
        return;
    }
    if (isLocal) {
        window.location.assign(`/my-books/quiz?id=${encodeURIComponent(bookId)}&topic=${chosenTopic.id}&amount=${amount}`);
        return;
    }
    const source = document.querySelector("input[name='questionSource']:checked")?.value || "ai";
    window.location.assign(`/book/${bookId}/topic/${chosenTopic.id}/quiz?amount=${amount}&source=${source}`);
});
overlay.addEventListener("click", (event) => {
    if (event.target === overlay || event.target.closest("[data-close-modal]")) closeCheck();
});
document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (overlay.classList.contains("active")) closeCheck();
    else closeDrawer();
});

// ------------------------------------------------------------ admin: topics

function updateStructureInfo(status, error) {
    const info = el("structureInfo");
    if (!info) return;
    info.textContent = {
        processing: "ИИ сейчас разбивает книгу на темы.",
        failed: error || "Не удалось разбить книгу на темы.",
        done: "Темы найдены автоматически или загружены вручную.",
        none: "Книга ещё не разбита на темы.",
    }[status] || "";
    el("restructureBtn").disabled = status === "processing";
}

el("restructureBtn")?.addEventListener("click", async () => {
    if (topics.length && !window.confirm("Текущие темы будут заменены новыми. Готовые вопросы к старым темам перестанут показываться. Продолжить?")) return;
    try {
        await fetchJson(`/book/${bookId}/structure`, { method: "POST" });
        updateStructureInfo("processing");
        setTopics([]);
        asideStatus.hidden = false;
        asideStatus.innerHTML = '<span class="spinner" aria-hidden="true"></span> ';
        asideStatus.append("ИИ разбивает книгу на темы. Список появится здесь сам.");
        checkBtn.disabled = true;
        pollStructure();
    } catch (error) {
        window.alert(error.message);
    }
});

el("saveJsonBtn")?.addEventListener("click", async () => {
    const message = el("jsonMessage");
    let payload;
    try {
        payload = JSON.parse(el("topicsJson").value);
        if (!Array.isArray(payload) || !payload.length) throw new Error();
    } catch (_) {
        message.textContent = "Нужен JSON-массив тем с полями title, content, start_page, end_page.";
        return;
    }
    try {
        await fetchJson(`/book/${bookId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        message.textContent = "Темы сохранены.";
        const book = await fetchJson(`/book/${bookId}`);
        await loadTopics(book);
    } catch (error) {
        message.textContent = error.message;
    }
});

el("deleteBookBtn")?.addEventListener("click", async () => {
    if (!window.confirm("Удалить книгу из библиотеки? Её больше не увидит никто из пользователей.")) return;
    try {
        await fetchJson(`/book/${bookId}`, { method: "DELETE" });
        window.location.href = "/";
    } catch (error) {
        window.alert(error.message);
    }
});

// ------------------------------------------------------------ local: retry structuring

el("localRetryBtn")?.addEventListener("click", async () => {
    const button = el("localRetryBtn");
    button.disabled = true;
    asideStatus.classList.remove("error");
    asideStatus.innerHTML = '<span class="spinner" aria-hidden="true"></span> ';
    asideStatus.append("ИИ разбивает книгу на темы…");
    try {
        localBook = await window.LocalBooks.structure(localBook, (step, a, b) => {
            if (step === "read" && b) asideStatus.lastChild.textContent = `Чтение страниц: ${a} из ${b}`;
            if (step === "structure") asideStatus.lastChild.textContent = "ИИ разбивает книгу на темы…";
        });
        el("localRetry").hidden = true;
        setTopics(localBook.topics);
    } catch (error) {
        asideStatus.textContent = error.message;
        asideStatus.classList.add("error");
    } finally {
        button.disabled = false;
    }
});

init();

})();
