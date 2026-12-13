window.fetchWithAuthRedirect = async function fetchWithAuthRedirect(input, init = {}) {
    const response = await window.fetch(input, init);

    if (response.status === 401) {
        const next = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        window.location.assign(`/auth/login?next=${encodeURIComponent(next)}`);
        return new Promise(() => {});
    }

    if (response.status === 403) {
        let errorCode = response.headers.get("X-Error-Code");

        if (!errorCode) {
            const errorData = await response.clone().json().catch(() => null);
            errorCode = errorData?.code;
        }

        if (errorCode === "EMAIL_NOT_VERIFIED") {
            window.location.assign("/users/me");
            return new Promise(() => {});
        }
    }

    return response;
};

/** Read a JSON body without throwing on empty or non-JSON answers. */
window.readJson = async function readJson(response) {
    const text = await response.text();
    if (!text) return null;
    try {
        return JSON.parse(text);
    } catch (_) {
        return { detail: text.slice(0, 300) };
    }
};

/** Turn an API error into a sentence for the user. */
window.apiErrorMessage = function apiErrorMessage(response, data, fallback) {
    if (response.status === 503) return "Сервис ИИ сейчас недоступен. Попробуйте ещё раз через минуту.";
    if (response.status === 502) return "ИИ ответил в неверном формате. Попробуйте ещё раз.";
    const detail = data?.detail;
    if (typeof detail === "string" && detail && detail !== "Internal Server Error") return detail;
    if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
    return fallback;
};

document.addEventListener("DOMContentLoaded", () => {
    const menuButton = document.getElementById("mobileMenuBtn");
    const menu = document.getElementById("mobileMenu");

    menuButton?.addEventListener("click", () => {
        const isOpen = menuButton.getAttribute("aria-expanded") === "true";
        menuButton.setAttribute("aria-expanded", String(!isOpen));
        menu.classList.toggle("is-open", !isOpen);
    });

    document.querySelectorAll("[data-logout]").forEach((button) => {
        button.addEventListener("click", async () => {
            button.disabled = true;
            await fetch("/auth/logout", { method: "POST" }).catch(() => null);
            window.location.assign("/");
        });
    });
});
