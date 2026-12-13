(() => {
    const form = document.getElementById("registerForm");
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

        const payload = {
            firstname: document.getElementById("firstname").value.trim(),
            lastname: document.getElementById("lastname").value.trim(),
            username: document.getElementById("username").value.trim(),
            email: document.getElementById("email").value.trim(),
            password: document.getElementById("password").value,
            confirm_password: document.getElementById("confirm_password").value
        };

        if (Object.values(payload).some((value) => !value)) return showMessage("Заполните все поля.", "error");
        if (payload.password !== payload.confirm_password) return showMessage("Пароли не совпадают.", "error");

        const button = form.querySelector(".register-button");
        button.disabled = true;
        button.textContent = "Создаём аккаунт…";

        try {
            const response = await fetch("/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json", "Accept": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.detail || "Не удалось создать аккаунт.");
            showMessage("Аккаунт создан. Переходим ко входу…", "success");
            setTimeout(() => location.assign("/auth/login"), 700);
        } catch (error) {
            showMessage(error.message || "Сервер временно недоступен.", "error");
            button.disabled = false;
            button.innerHTML = "Создать аккаунт <span aria-hidden=\"true\">→</span>";
        }
    });
})();
