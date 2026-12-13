(() => {

const root = document.getElementById("quiz");
if (!root) return;

const el = (id) => document.getElementById(id);
const params = new URLSearchParams(window.location.search);
const isLocal = root.dataset.local === "true";
const isAdmin = root.dataset.isAdmin === "true";
const bookId = isLocal ? params.get("id") : root.dataset.bookId;
const topicId = isLocal ? params.get("topic") : root.dataset.topicId;
const amount = Math.min(Math.max(Number(params.get("amount")) || 10, 1), 20);
const source = isLocal ? "ai" : (params.get("source") || "saved");
const apiBase = `/book/${bookId}/topic/${topicId}`;

const BOOK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 5a2 2 0 012-2h5v17H6a2 2 0 00-2 2V5z"/><path d="M20 5a2 2 0 00-2-2h-5v17h5a2 2 0 012 2V5z"/></svg>';
const TRASH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg>';

let questions = [];        // { id, question, variants:[{id, variant, is_correct}], evidence_quote, evidence_page, chosen }
let finished = false;
let startedAt = 0;
let topic = null;          // { id, title, start_page, end_page, content? }
let localBook = null;

// ------------------------------------------------------------ helpers

async function api(url, options = {}) {
    const response = await window.fetchWithAuthRedirect(url, {
        ...options,
        headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) },
    });
    const data = await window.readJson(response);
    if (!response.ok) throw new Error(window.apiErrorMessage(response, data, `Ошибка ${response.status}`));
    return data;
}

function shuffle(list) {
    const result = list.slice();
    for (let i = result.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

function showStatus(text, isError = false, withSpinner = false) {
    const box = el("quizStatus");
    box.hidden = false;
    box.className = `status-box${isError ? " error" : ""}`;
    box.replaceChildren();
    if (withSpinner) box.insertAdjacentHTML("afterbegin", '<span class="spinner" aria-hidden="true"></span>');
    box.append(document.createTextNode(text));
}

function bookLink() {
    return isLocal
        ? `/my-books/read?id=${encodeURIComponent(bookId)}&topic=${topicId}`
        : `/book?book_id=${bookId}&topic_id=${topicId}`;
}

// ------------------------------------------------------------ loading

async function loadTopic() {
    if (isLocal) {
        const found = await window.LocalBooks.getTopic(bookId, topicId);
        localBook = found.book;
        topic = found.topic;
        if (!topic) throw new Error("Тема не найдена в этом браузере.");
        return;
    }
    const data = await api(`/book/${bookId}/topic/all`);
    topic = (data?.topics || []).find((t) => String(t.id) === String(topicId)) || null;
}

async function loadQuestions() {
    const cacheKey = `quiz:${window.location.pathname}${window.location.search}`;
    if (source === "ai") {
        const cached = sessionStorage.getItem(cacheKey);
        if (cached) return JSON.parse(cached);

        showStatus("ИИ составляет вопросы по теме. Обычно это занимает 20–40 секунд.", false, true);
        const data = isLocal
            ? await api("/my-books/questions", { method: "POST", body: JSON.stringify({ content: topic.content, amount }) })
            : await api(`${apiBase}/question/generate/${amount}`, { method: "POST" });
        const list = data?.questions || [];
        sessionStorage.setItem(cacheKey, JSON.stringify(list));
        return list;
    }

    const list = await api(`${apiBase}/question?amount=${amount}`);
    const variants = await Promise.all(list.map((q) => api(`${apiBase}/question/${q.id}/variant/all`)));
    return list.map((q, i) => ({ ...q, variants: variants[i]?.variants || [] }));
}

async function init() {
    el("backLink").href = bookLink();
    el("resultBack").href = bookLink();
    el("resultAgain").href = isLocal
        ? `/my-books/quiz?id=${encodeURIComponent(bookId)}&topic=${topicId}&amount=${amount}&t=${Date.now()}`
        : `${apiBase}/quiz?amount=${amount}&source=ai&t=${Date.now()}`;

    if (!bookId || !topicId) {
        showStatus("Тема не выбрана.", true);
        return;
    }

    try {
        await loadTopic();
        if (topic) el("quizTopic").textContent = topic.title;
        const loaded = await loadQuestions();
        questions = loaded.map((q) => ({ ...q, variants: shuffle(q.variants || []), chosen: null }));
    } catch (error) {
        showStatus(error.message || "Не удалось загрузить вопросы.", true);
        return;
    }

    el("quizStatus").hidden = true;
    el("quizMeta").hidden = false;
    if (el("editBtn")) el("editBtn").hidden = source !== "saved";

    if (!questions.length) {
        showStatus(source === "saved"
            ? "По этой теме пока нет готовых вопросов. Вернитесь к книге и выберите «Новые вопросы от ИИ»."
            : "ИИ не вернул вопросов. Попробуйте ещё раз.", false);
        el("quizCounter").textContent = "Вопросов: 0";
        return;
    }

    startedAt = Date.now();
    el("quizProgress").hidden = false;
    el("quizActions").hidden = false;
    render();
}

// ------------------------------------------------------------ test

function updateCounter() {
    const answered = questions.filter((q) => q.chosen !== null).length;
    el("quizCounter").textContent = finished
        ? `Правильно: ${questions.filter(isCorrect).length} из ${questions.length}`
        : `Отвечено: ${answered} из ${questions.length}`;
    el("quizProgress").firstElementChild.style.width = `${(answered / questions.length) * 100}%`;
}

const isCorrect = (q) => q.chosen !== null && q.variants.find((v) => v.id === q.chosen)?.is_correct;

function render() {
    const list = el("quizList");
    list.replaceChildren(...questions.map(buildCard));
    updateCounter();
}

function buildCard(q) {
    const card = document.createElement("li");
    card.className = "q-card";
    card.dataset.questionId = String(q.id);

    const head = document.createElement("div");
    head.className = "q-head";
    const text = document.createElement("h2");
    text.className = "q-text";
    text.textContent = q.question;
    text.setAttribute("data-i18n-ignore", "");
    head.appendChild(text);

    const options = document.createElement("div");
    options.className = "q-options";
    options.setAttribute("role", "group");
    options.setAttribute("aria-label", q.question);

    q.variants.forEach((variant) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "q-option";
        const label = document.createElement("span");
        label.textContent = variant.variant;
        label.setAttribute("data-i18n-ignore", "");
        button.appendChild(label);

        if (!finished) {
            const chosen = q.chosen === variant.id;
            button.classList.toggle("is-chosen", chosen);
            button.setAttribute("aria-pressed", String(chosen));
            button.addEventListener("click", () => {
                q.chosen = variant.id;
                options.querySelectorAll(".q-option").forEach((b) => {
                    b.classList.remove("is-chosen");
                    b.setAttribute("aria-pressed", "false");
                });
                button.classList.add("is-chosen");
                button.setAttribute("aria-pressed", "true");
                updateCounter();
            });
        } else {
            button.disabled = true;
            const mine = q.chosen === variant.id;
            if (variant.is_correct) button.classList.add("is-correct");
            else if (mine) button.classList.add("is-wrong");
            const note = mine ? "Ваш ответ" : variant.is_correct ? "Правильный ответ" : "";
            if (note) {
                const small = document.createElement("span");
                small.className = "q-option-note";
                small.textContent = note;
                button.appendChild(small);
            }
        }
        options.appendChild(button);
    });

    card.append(head, options);

    if (finished) {
        const foot = document.createElement("div");
        foot.className = "q-foot";
        const verdict = document.createElement("span");
        if (q.chosen === null) {
            verdict.className = "q-verdict q-verdict-skipped";
            verdict.textContent = "Без ответа";
        } else if (isCorrect(q)) {
            verdict.className = "q-verdict q-verdict-correct";
            verdict.textContent = "Верно";
        } else {
            verdict.className = "q-verdict q-verdict-wrong";
            verdict.textContent = "Ошибка";
        }

        const proof = document.createElement("button");
        proof.type = "button";
        proof.className = "btn proof-btn";
        proof.innerHTML = BOOK_ICON;
        proof.append(document.createTextNode("Показать в книге"));
        proof.addEventListener("click", () => showProof(q, card, proof));

        foot.append(verdict, proof);
        card.appendChild(foot);
    }
    return card;
}

function requestFinish() {
    const unanswered = questions.filter((q) => q.chosen === null).length;
    if (!unanswered) {
        finish();
        return;
    }
    el("confirmText").textContent = `Без ответа: ${unanswered}. Такие вопросы будут засчитаны как ошибки.`;
    toggleConfirm(true);
}

function toggleConfirm(open) {
    const overlay = el("confirmOverlay");
    overlay.classList.toggle("active", open);
    overlay.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("modal-open", open);
    (open ? el("confirmCancel") : el("finishBtn")).focus();
}

function finish() {
    toggleConfirm(false);
    finished = true;
    const correct = questions.filter(isCorrect).length;
    const total = questions.length;
    const seconds = Math.round((Date.now() - startedAt) / 1000);
    const share = correct / total;

    el("resultScore").innerHTML = "";
    el("resultScore").append(String(correct));
    const small = document.createElement("small");
    small.textContent = ` / ${total}`;
    el("resultScore").appendChild(small);
    el("resultTitle").textContent = share >= 0.85 ? "Отлично, тема усвоена" : share >= 0.6 ? "Хорошо, но есть ошибки" : "Тему стоит перечитать";
    el("resultDetails").textContent = `Время: ${Math.floor(seconds / 60)} мин ${seconds % 60} сек. Ниже ваши ответы. Нажмите «Показать в книге», чтобы увидеть, где написан правильный ответ.`;
    el("result").hidden = false;
    el("quizActions").hidden = true;
    el("quizProgress").hidden = true;
    if (el("editBtn")) el("editBtn").hidden = true;
    render();
    el("result").scrollIntoView({ behavior: "smooth", block: "start" });
    el("resultTitle").setAttribute("tabindex", "-1");
    el("resultTitle").focus({ preventScroll: true });
}

el("finishBtn").addEventListener("click", requestFinish);
el("confirmCancel").addEventListener("click", () => toggleConfirm(false));
el("confirmFinish").addEventListener("click", finish);
el("confirmOverlay").addEventListener("click", (event) => {
    if (event.target === el("confirmOverlay")) toggleConfirm(false);
});

// ------------------------------------------------------------ proof in the book

const panel = el("proofPanel");
let viewer = null;
let viewerReady = null;
let activeCard = null;
let activeButton = null;
let proofRequest = 0;

async function ensureViewer() {
    if (!viewerReady) {
        viewerReady = (async () => {
            let pdfSource;
            if (isLocal) {
                pdfSource = await localBook.pdf.arrayBuffer();
            } else {
                const book = await api(`/book/${bookId}`);
                pdfSource = book.pdf_file;
            }
            viewer = new window.ElverPdf.Viewer({ container: el("proofBody"), maxWidth: 720 });
            await viewer.open(pdfSource);
        })();
        viewerReady.catch(() => { viewerReady = null; });
    }
    return viewerReady;
}

async function getEvidence(q) {
    if (q.evidence_quote) return { quote: q.evidence_quote, page: q.evidence_page };
    const correct = q.variants.find((v) => v.is_correct)?.variant || "";
    const data = isLocal
        ? await api("/my-books/evidence", { method: "POST", body: JSON.stringify({ content: topic.content, question: q.question, correct_answer: correct }) })
        : await api(`${apiBase}/question/${q.id}/evidence`, { method: "POST" });
    q.evidence_quote = data.quote;
    q.evidence_page = data.page;
    return data;
}

function setProofPage(text) {
    el("proofPage").textContent = text;
}

function openPanel() {
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    document.body.classList.add("proof-open");
}

function closePanel() {
    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
    document.body.classList.remove("proof-open");
    activeCard?.classList.remove("is-proof");
    activeButton?.classList.remove("is-open");
    activeButton?.focus();
    activeCard = null;
    activeButton = null;
}

async function showProof(q, card, button) {
    const request = ++proofRequest;
    activeCard?.classList.remove("is-proof");
    activeButton?.classList.remove("is-open");
    activeCard = card;
    activeButton = button;
    card.classList.add("is-proof");
    button.classList.add("is-open");

    openPanel();
    const quoteBox = el("proofQuote");
    quoteBox.hidden = true;
    setProofPage("Ищем ответ в тексте темы…");

    let evidence;
    try {
        [evidence] = await Promise.all([getEvidence(q), ensureViewer()]);
    } catch (error) {
        if (request !== proofRequest) return;
        setProofPage(error.message || "Не удалось найти ответ в книге.");
        return;
    }
    if (request !== proofRequest) return;

    quoteBox.replaceChildren();
    const mark = document.createElement("mark");
    mark.textContent = evidence.quote;
    mark.setAttribute("data-i18n-ignore", "");
    quoteBox.appendChild(mark);
    quoteBox.hidden = false;

    // Search the page the AI pointed to first, then the rest of the topic.
    const pages = [];
    if (evidence.page) pages.push(evidence.page, evidence.page + 1, evidence.page - 1);
    if (topic) for (let p = topic.start_page; p <= topic.end_page; p += 1) pages.push(p);

    if (pages.length) viewer.goToPage(pages[0], "auto");
    const foundPage = await viewer.highlight(evidence.quote, pages);
    if (request !== proofRequest) return;

    if (foundPage) {
        setProofPage(`Страница ${foundPage}`);
    } else {
        setProofPage(pages.length ? `Страница ${pages[0]}` : "");
        const note = document.createElement("span");
        note.className = "proof-quote-note";
        note.textContent = "Точное место на странице не найдено — вот этот фрагмент из текста темы.";
        quoteBox.appendChild(note);
    }
}

el("proofClose").addEventListener("click", closePanel);
document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (el("confirmOverlay").classList.contains("active")) toggleConfirm(false);
    else if (panel.classList.contains("is-open")) closePanel();
});

// ------------------------------------------------------------ admin: edit saved questions

let editing = false;
let backup = null;
let drafts = [];

function enterEdit() {
    editing = true;
    backup = JSON.parse(JSON.stringify(questions));
    drafts = [];
    el("editBar").hidden = false;
    el("addQuestionBtn").hidden = false;
    el("quizActions").hidden = true;
    el("editBtn").hidden = true;
    renderEdit();
}

function exitEdit() {
    editing = false;
    el("editBar").hidden = true;
    el("addQuestionBtn").hidden = true;
    el("quizActions").hidden = !questions.length;
    el("editBtn").hidden = false;
    render();
}

function editInput(value, onInput, placeholder) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "edit-input";
    input.value = value;
    input.placeholder = placeholder;
    input.addEventListener("input", () => onInput(input.value));
    return input;
}

function iconButton(title, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "icon-btn";
    button.title = title;
    button.setAttribute("aria-label", title);
    button.innerHTML = TRASH_ICON;
    button.addEventListener("click", onClick);
    return button;
}

function editCard(item, { draft }) {
    const card = document.createElement("li");
    card.className = `q-card${draft ? " is-draft" : ""}`;
    const head = document.createElement("div");
    head.className = "q-head";
    head.appendChild(editInput(item.question, (v) => { item.question = v; }, "Текст вопроса"));
    head.appendChild(iconButton(draft ? "Убрать черновик" : "Удалить вопрос", async () => {
        if (draft) {
            drafts = drafts.filter((d) => d !== item);
            renderEdit();
            return;
        }
        if (!window.confirm("Удалить этот вопрос вместе с вариантами?")) return;
        try {
            await api(`${apiBase}/question/${item.id}`, { method: "DELETE" });
            questions = questions.filter((q) => q.id !== item.id);
            backup = backup.filter((q) => q.id !== item.id);
            renderEdit();
        } catch (error) {
            window.alert(error.message);
        }
    }));

    const options = document.createElement("div");
    options.className = "q-options";
    const group = `correct-${draft ? "d" : "q"}-${item.id}`;
    item.variants.forEach((variant) => {
        const row = document.createElement("div");
        row.className = "edit-row";
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = group;
        radio.checked = Boolean(variant.is_correct);
        radio.title = "Правильный вариант";
        radio.setAttribute("aria-label", "Правильный вариант");
        radio.addEventListener("change", () => item.variants.forEach((v) => { v.is_correct = v === variant; }));
        row.append(radio, editInput(variant.variant, (v) => { variant.variant = v; }, "Текст варианта"));
        row.appendChild(iconButton("Удалить вариант", async () => {
            if (item.variants.length <= 2) {
                window.alert("У вопроса должно оставаться минимум 2 варианта ответа.");
                return;
            }
            if (variant.id && !draft && !variant.isNew) {
                if (!window.confirm("Удалить этот вариант ответа?")) return;
                try {
                    await api(`${apiBase}/question/${item.id}/variant/${variant.id}`, { method: "DELETE" });
                } catch (error) {
                    window.alert(error.message);
                    return;
                }
                const original = backup.find((q) => q.id === item.id);
                if (original) original.variants = original.variants.filter((v) => v.id !== variant.id);
            }
            item.variants = item.variants.filter((v) => v !== variant);
            renderEdit();
        }));
        options.appendChild(row);
    });

    const addVariant = document.createElement("button");
    addVariant.type = "button";
    addVariant.className = "btn btn-text";
    addVariant.textContent = "Добавить вариант";
    addVariant.addEventListener("click", () => {
        item.variants.push({ id: null, variant: "", is_correct: false, isNew: true });
        renderEdit();
    });

    card.append(head, options, addVariant);
    return card;
}

function renderEdit() {
    el("quizList").replaceChildren(
        ...questions.map((q) => editCard(q, { draft: false })),
        ...drafts.map((d) => editCard(d, { draft: true })),
    );
}

async function saveEdit() {
    const all = [...questions, ...drafts];
    for (const q of all) {
        const filled = q.variants.filter((v) => v.variant.trim());
        if (!q.question.trim()) return window.alert("Заполните текст каждого вопроса.");
        if (filled.length < 2) return window.alert("У каждого вопроса должно быть минимум 2 варианта ответа.");
        if (!filled.some((v) => v.is_correct)) return window.alert("Отметьте правильный вариант для каждого вопроса.");
    }

    try {
        for (const draft of drafts) {
            const created = await api(`${apiBase}/question`, { method: "POST", body: JSON.stringify({ question: draft.question.trim() }) });
            for (const v of draft.variants.filter((x) => x.variant.trim())) {
                await api(`${apiBase}/question/${created.id}/variant`, { method: "POST", body: JSON.stringify({ variant: v.variant.trim(), is_correct: Boolean(v.is_correct) }) });
            }
        }
        for (const q of questions) {
            const original = backup.find((b) => b.id === q.id);
            if (!original) continue;
            if (original.question !== q.question) {
                await api(`${apiBase}/question/${q.id}`, { method: "PUT", body: JSON.stringify({ question: q.question.trim() }) });
            }
            for (const v of q.variants.filter((x) => x.variant.trim())) {
                if (v.isNew) {
                    await api(`${apiBase}/question/${q.id}/variant`, { method: "POST", body: JSON.stringify({ variant: v.variant.trim(), is_correct: Boolean(v.is_correct) }) });
                    continue;
                }
                const ov = original.variants.find((x) => x.id === v.id);
                if (ov && (ov.variant !== v.variant || Boolean(ov.is_correct) !== Boolean(v.is_correct))) {
                    await api(`${apiBase}/question/${q.id}/variant/${v.id}`, { method: "PUT", body: JSON.stringify({ variant: v.variant.trim(), is_correct: Boolean(v.is_correct) }) });
                }
            }
        }
    } catch (error) {
        window.alert(error.message || "Не удалось сохранить изменения.");
        return;
    }
    window.location.reload();
}

let draftCounter = 0;
el("editBtn")?.addEventListener("click", enterEdit);
el("editCancel").addEventListener("click", () => {
    questions = backup;
    drafts = [];
    exitEdit();
});
el("editSave").addEventListener("click", saveEdit);
el("addQuestionBtn").addEventListener("click", () => {
    draftCounter += 1;
    drafts.push({ id: draftCounter, question: "", variants: [{ variant: "", is_correct: true }, { variant: "", is_correct: false }] });
    renderEdit();
});

init();

})();
