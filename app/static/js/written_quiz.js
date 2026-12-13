(() => {

const container = document.getElementById("writtenQuiz");
if (!container) return;

const el = (id) => document.getElementById(id);
const params = new URLSearchParams(window.location.search);
const isLocal = container.dataset.local === "true";
const bookId = isLocal ? params.get("id") : container.dataset.bookId;
const topicId = isLocal ? params.get("topic") : container.dataset.topicId;

const form = el("writtenQuizForm");
const answerEl = el("userAnswere");
const submitBtn = el("writtenQuizSubmit");
const errorEl = el("writtenQuizError");
const resultEl = el("writtenQuizResult");
const responseEl = el("writtenQuizResponse");

const backHref = isLocal
    ? `/my-books/read?id=${encodeURIComponent(bookId)}&topic=${topicId}`
    : `/book?book_id=${bookId}&topic_id=${topicId}`;
el("backLink").href = backHref;
el("writtenBackBtn").href = backHref;

let localContent = null;

async function loadTopicTitle() {
    try {
        if (isLocal) {
            const { topic } = await window.LocalBooks.getTopic(bookId, topicId);
            if (!topic) throw new Error();
            localContent = topic.content;
            el("writtenTopic").textContent = topic.title;
        } else {
            const response = await window.fetchWithAuthRedirect(`/book/${bookId}/topic/all`, { headers: { Accept: "application/json" } });
            const data = await window.readJson(response);
            const topic = (data?.topics || []).find((t) => String(t.id) === String(topicId));
            if (topic) el("writtenTopic").textContent = topic.title;
        }
    } catch (_) {
        if (isLocal) showError("Тема не найдена в этом браузере.");
    }
}

function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
}

function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.textContent = isLoading ? "ИИ проверяет…" : "Проверить пересказ";
}

function renderMarkdown(element, text) {
    const html = window.marked?.parse ? window.marked.parse(text) : null;
    if (html && window.DOMPurify) {
        element.innerHTML = window.DOMPurify.sanitize(html);
    } else {
        element.textContent = text;
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorEl.hidden = true;
    const answer = answerEl.value.trim();
    if (!answer) {
        showError("Напишите пересказ перед проверкой.");
        answerEl.focus();
        return;
    }
    if (isLocal && !localContent) {
        showError("Тема не найдена в этом браузере.");
        return;
    }

    setLoading(true);
    try {
        const url = isLocal ? "/my-books/written" : `/book/${bookId}/topic/${topicId}/written_quiz`;
        const body = isLocal ? { content: localContent, user_answere: answer } : { user_answere: answer };
        const response = await window.fetchWithAuthRedirect(url, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(body),
        });
        const data = await window.readJson(response);
        if (!response.ok) throw new Error(window.apiErrorMessage(response, data, "Не удалось проверить пересказ."));
        if (!data?.content) throw new Error("ИИ не вернул ответ. Попробуйте ещё раз.");

        renderMarkdown(responseEl, data.content);
        form.hidden = true;
        resultEl.hidden = false;
        resultEl.querySelector("h2").setAttribute("tabindex", "-1");
        resultEl.querySelector("h2").focus();
    } catch (error) {
        showError(error.message || "Не удалось проверить пересказ.");
    } finally {
        setLoading(false);
    }
});

el("writtenQuizRestart").addEventListener("click", () => {
    responseEl.replaceChildren();
    resultEl.hidden = true;
    form.hidden = false;
    answerEl.focus();
});

loadTopicTitle();

})();
