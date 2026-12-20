// Spoločné drobnosti pre všetky stránky.

document.addEventListener("DOMContentLoaded", () => {
    // Rok v pätičke
    document.querySelectorAll("#year").forEach((el) => {
        el.textContent = new Date().getFullYear();
    });

    // Mobilné menu
    const navToggle = document.getElementById("navToggle");
    const navLinks = document.getElementById("navLinks");
    if (navToggle && navLinks) {
        navToggle.addEventListener("click", () => {
            const isOpen = navLinks.classList.toggle("open");
            navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
        });
    }

    // Kontaktné modálne okno a odosielanie formulára (SK / EN / HU)
    const modal = document.getElementById("contactModal");
    const openBtns = document.querySelectorAll('#openContactModal, [data-open-contact]');
    const cancelBtn = document.getElementById("cancelContactModal");
    const form = modal ? modal.querySelector("form.modal-form") : null;

    if (!modal || !form) return;

    function detectLang() {
        const path = window.location.pathname.toLowerCase();
        if (path.includes("/hu/") || path.startsWith("/hu")) return "hu";
        if (path.includes("/en/") || path.startsWith("/en")) return "en";

        const htmlLang = (document.documentElement.lang || "sk").toLowerCase();
        if (htmlLang.startsWith("hu")) return "hu";
        if (htmlLang.startsWith("en")) return "en";
        return "sk";
    }

    const lang = detectLang();

    const messages = {
        sk: {
            sendingBtn: "Odosielam...",
            sendingStatus: "Odosielam správu...",
            success: "Správa bola úspešne odoslaná. Ďakujem!",
            errorSend: "Správu sa nepodarilo odoslať. Skúste to znova.",
            errorNetwork: "Chyba pripojenia pri odosielaní správy.",
            requiredField: "Vyplňte toto pole.",
            invalidEmail: "Zadajte platnú e-mailovú adresu."
        },
        en: {
            sendingBtn: "Sending...",
            sendingStatus: "Sending message...",
            success: "Message sent successfully. Thank you!",
            errorSend: "Failed to send message. Please try again.",
            errorNetwork: "Connection error while sending message.",
            requiredField: "Please fill out this field.",
            invalidEmail: "Please enter a valid email address."
        },
        hu: {
            sendingBtn: "Küldés...",
            sendingStatus: "Üzenet küldése...",
            success: "Az üzenet sikeresen elküldve. Köszönöm!",
            errorSend: "Az üzenetet nem sikerült elküldeni. Próbálja meg újra.",
            errorNetwork: "Kapcsolati hiba az üzenet küldése közben.",
            requiredField: "Töltse ki ezt a mezőt.",
            invalidEmail: "Adjon meg érvényes e-mail-címet."
        }
    };

    const t = messages[lang] || messages.sk;

    // Priama validácia polí podľa aktuálneho jazyka (iba viditeľné polia s required/type=email)
    const fields = Array.from(form.querySelectorAll("input, textarea")).filter(
        (el) => el.type !== "hidden" && el.type !== "checkbox"
    );

    function validateField(field) {
        field.setCustomValidity("");
        if (field.validity.valueMissing) {
            field.setCustomValidity(t.requiredField);
        } else if (field.type === "email" && field.validity.typeMismatch) {
            field.setCustomValidity(t.invalidEmail);
        }
    }

    fields.forEach((field) => {
        field.addEventListener("input", () => validateField(field));
        field.addEventListener("change", () => validateField(field));
        field.addEventListener("invalid", () => validateField(field));
    });

    let statusEl = document.getElementById("formStatus");
    if (!statusEl) {
        statusEl = document.createElement("div");
        statusEl.id = "formStatus";
        statusEl.style.marginTop = "12px";
        statusEl.style.fontSize = "0.95rem";
        form.appendChild(statusEl);
    }

    let closeTimer = null;

    function openContactModal() {
        if (closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = null;
        }
        statusEl.textContent = "";
        fields.forEach((field) => field.setCustomValidity(""));
        modal.classList.add("is-open", "active", "open", "show");
        modal.setAttribute("aria-hidden", "false");
        modal.style.display = "flex";
    }

    function closeContactModal() {
        if (closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = null;
        }
        modal.classList.remove("is-open", "active", "open", "show");
        modal.setAttribute("aria-hidden", "true");
        modal.style.display = "none";
    }

    openBtns.forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            openContactModal();
        });
    });

    if (cancelBtn) {
        cancelBtn.addEventListener("click", closeContactModal);
    }

    // Zatvorenie kliknutím na pozadie mimo modálneho okna
    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            closeContactModal();
        }
    });

    // Zatvorenie klávesom Escape
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal.getAttribute("aria-hidden") === "false") {
            closeContactModal();
        }
    });

    form.addEventListener("submit", async(e) => {
        e.preventDefault();

        fields.forEach((field) => validateField(field));
        if (!form.reportValidity()) return;

        const submitBtn = form.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn ? submitBtn.textContent : "";

        statusEl.style.color = "#333";
        statusEl.textContent = t.sendingStatus;
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = t.sendingBtn;
        }

        try {
            const formData = new FormData(form);
            const response = await fetch(form.action, {
                method: "POST",
                body: formData,
                headers: {
                    "Accept": "application/json"
                }
            });

            let result = null;
            try {
                result = await response.json();
            } catch {
                result = null;
            }

            if (response.ok && result && result.success) {
                statusEl.style.color = "#15803d";
                statusEl.textContent = t.success;
                form.reset();
                fields.forEach((field) => field.setCustomValidity(""));

                closeTimer = setTimeout(() => {
                    statusEl.textContent = "";
                    closeContactModal();
                }, 1500);
            } else {
                statusEl.style.color = "#b91c1c";
                statusEl.textContent = (result && result.message) || t.errorSend;
            }
        } catch (err) {
            statusEl.style.color = "#b91c1c";
            statusEl.textContent = t.errorNetwork;
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = originalBtnText;
            }
        }
    });
});