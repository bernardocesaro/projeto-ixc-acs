import { signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
import { auth } from "./firebase.js";
import { apiRequest, saveOperator, getOperator, waitForUser } from "./api.js";

const loginForm     = document.querySelector("#loginForm");
const emailInput    = document.querySelector("#emailInput");
const passwordInput = document.querySelector("#passwordInput");
const loginButton   = document.querySelector("#loginButton");
const feedback      = document.querySelector("#feedback");

// Mensagens em português para os erros mais comuns do Firebase
const FIREBASE_ERRORS = {
    "auth/invalid-credential":     "E-mail ou senha inválidos",
    "auth/invalid-email":          "E-mail inválido",
    "auth/user-disabled":          "Usuário desativado. Fale com o administrador",
    "auth/too-many-requests":      "Muitas tentativas. Aguarde alguns minutos e tente de novo",
    "auth/network-request-failed": "Sem conexão com a internet"
};

function showMessage(text, isError) {
    feedback.className   = `small text-center mt-3 mb-0 ${isError ? "feedback-error" : "text-muted-ixc"}`;
    feedback.textContent = text;
}

// Se o operador já está logado, vai direto para o dashboard
const currentUser = await waitForUser();

if (currentUser && getOperator()) {
    window.location.href = "/pages/dashboard.html";
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email    = emailInput.value.trim();
    const password = passwordInput.value;

    showMessage("Autenticando...", false);
    loginButton.disabled = true;

    try {
        // 1) Confere e-mail e senha no Firebase
        await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
        console.error("Falha no login do Firebase", error.code);
        showMessage(FIREBASE_ERRORS[error.code] || "Não foi possível entrar. Tente novamente", true);
        loginButton.disabled = false;
        return;
    }

    try {
        // 2) Avisa o backend: ele confere o token, registra o login no log
        //    e devolve os dados do operador (POST /auth/operator → { operator })
        const data = await apiRequest("/auth/operator", { method: "POST" });

        saveOperator(data.operator);
        window.location.href = "/pages/dashboard.html";
    } catch (error) {
        console.error("Falha no login do backend", error);

        // Entrou no Firebase mas o backend recusou (ex.: não é operador): desloga
        await signOut(auth);

        showMessage(error.message === "Failed to fetch"
            ? "Não foi possível conectar ao servidor. O backend está rodando?"
            : error.message, true);
    } finally {
        loginButton.disabled = false;
    }
});
