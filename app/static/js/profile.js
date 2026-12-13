(() => {

(function initProfilePage() {

    const verificationEl = document.getElementById("emailVerification");

    if (!verificationEl || verificationEl.classList.contains("is-verified")) {
        return;
    }

    const userId = verificationEl.dataset.userId;
    const email = verificationEl.dataset.email;
    const sendBtn = document.getElementById("sendVerificationCodeBtn");
    const resendBtn = document.getElementById("resendVerificationCodeBtn");
    const form = document.getElementById("emailVerificationForm");
    const codeInput = document.getElementById("emailVerificationCode");
    const confirmBtn = document.getElementById("confirmVerificationCodeBtn");
    const messageEl = document.getElementById("emailVerificationMessage");
    const hintEl = document.getElementById("emailVerificationHint");

    if (!messageEl) {
        return;
    }

    if (!userId || !sendBtn || !resendBtn || !form || !codeInput || !confirmBtn || !hintEl) {
        showMessage("Не удалось подготовить подтверждение email. Обновите страницу.", "error");
        return;
    }

    sendBtn.addEventListener("click", sendVerificationCode);
    resendBtn.addEventListener("click", sendVerificationCode);
    form.addEventListener("submit", confirmEmailCode);

    async function sendVerificationCode() {
        setLoading(sendBtn, true, "Отправляем...");
        setLoading(resendBtn, true, "Отправляем...");
        showMessage("");

        try {
            const response = await window.fetchWithAuthRedirect(
                `/auth/verify_email/${encodeURIComponent(userId)}`,
                { method: "POST", headers: { "Accept": "application/json" } }
            );
            const data = await readResponse(response);

            if (!response.ok) {
                throw new Error(data?.detail || `Сервер вернул ошибку ${response.status}`);
            }

            sendBtn.hidden = true;
            resendBtn.hidden = false;
            form.hidden = false;
            hintEl.textContent = `Код отправлен на ${email}. Он действует 10 минут.`;
            showMessage(data?.message || "Код отправлен на вашу почту.", "success");
            codeInput.focus();
        } catch (error) {
            console.error("Не удалось отправить код подтверждения:", error);
            showMessage(error.message || "Не удалось отправить код. Попробуйте ещё раз.", "error");
        } finally {
            setLoading(sendBtn, false, "Отправить код");
            setLoading(resendBtn, false, "Отправить код повторно");
        }
    }

    async function confirmEmailCode(event) {
        event.preventDefault();

        const code = codeInput.value.trim();
        if (!code) {
            showMessage("Введите код из письма.", "error");
            codeInput.focus();
            return;
        }

        setLoading(confirmBtn, true, "Проверяем...");
        showMessage("");

        try {
            const response = await window.fetchWithAuthRedirect(
                `/auth/verify_email/${encodeURIComponent(userId)}/confirm`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json", "Accept": "application/json" },
                    body: JSON.stringify({ code })
                }
            );
            const data = await readResponse(response);

            if (!response.ok) {
                throw new Error(getConfirmationError(data?.detail, response.status));
            }

            showVerifiedState(data?.message || "Email подтверждён.");
        } catch (error) {
            console.error("Не удалось подтвердить email:", error);
            showMessage(error.message || "Не удалось подтвердить код. Попробуйте ещё раз.", "error");
        } finally {
            setLoading(confirmBtn, false, "Подтвердить");
        }
    }

    function showVerifiedState(message) {
        verificationEl.classList.add("is-verified");
        document.getElementById("emailVerificationState").textContent = "Email подтверждён";
        document.getElementById("emailVerificationIcon").textContent = "✓";
        sendBtn.hidden = true;
        resendBtn.hidden = true;
        form.hidden = true;
        hintEl.hidden = true;
        showMessage(message, "success");
    }

    function getConfirmationError(detail, status) {
        if (detail === "wrong code") return "Неверный код. Проверьте письмо и попробуйте ещё раз.";
        if (detail === "code expired") return "Срок действия кода истёк. Отправьте новый код.";
        return detail || `Сервер вернул ошибку ${status}`;
    }

    function setLoading(button, isLoading, text) {
        if (!button) return;
        button.disabled = isLoading;
        button.textContent = text;
    }

    function showMessage(text, type = "") {
        messageEl.textContent = text;
        messageEl.className = `profile-verification-message ${type}`.trim();
    }

})();

async function readResponse(response) {

    const text = await response.text();

    if (!text) {
        return null;
    }

    try {
        return JSON.parse(text);
    } catch (error) {
        return { detail: text };
    }

}

})();
