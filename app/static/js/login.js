(() => {
    const form = document.getElementById("loginForm");
    const message = document.getElementById("message");
    if (!form || form.dataset.bound) return;
    form.dataset.bound = "true";

    const showMessage = (text, type) => {
        message.className = `message ${type}`;
        message.textContent = text;
    };

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        message.className = "message";
        message.textContent = "";

        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;
        if (!username || !password) return showMessage("Заполните оба поля.", "error");

        const button = form.querySelector(".register-button");
        button.disabled = true;
        button.textContent = "Входим…";
        const body = new URLSearchParams({ username, password });

        try {
            const response = await fetch("/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json" },
                body
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.detail || "Не удалось войти. Проверьте данные.");

            showMessage("Вход выполнен. Открываем библиотеку…", "success");
            const requestedNext = new URLSearchParams(location.search).get("next");
            let nextUrl = "/";
            if (requestedNext) {
                const parsed = new URL(requestedNext, location.origin);
                if (parsed.origin === location.origin) nextUrl = `${parsed.pathname}${parsed.search}${parsed.hash}`;
            }
            setTimeout(() => location.assign(nextUrl), 500);
        } catch (error) {
            showMessage(error.message || "Сервер временно недоступен.", "error");
            button.disabled = false;
            button.innerHTML = "Войти <span aria-hidden=\"true\">→</span>";
        }
    });
})();
