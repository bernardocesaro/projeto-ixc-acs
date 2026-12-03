// Funções compartilhadas por todas as telas:
// endereço da API, sessão do operador e chamadas com fetch.
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
import { auth } from "./firebase.js";

// Endereço da API publicada no Render. Para usar o backend local, troque por "http://localhost:3000".
export const API_URL = "https://projeto-ixc-acs.onrender.com";

// Dados do operador que o backend devolve no login (nome, nível de acesso, provedor)
const OPERATOR_KEY = "ixc_operator";

export function saveOperator(operator) {
    localStorage.setItem(OPERATOR_KEY, JSON.stringify(operator));
}

export function getOperator() {
    const operator = localStorage.getItem(OPERATOR_KEY);
    return operator ? JSON.parse(operator) : null;
}

// Sai do sistema: desloga do Firebase, apaga os dados e volta para o login
export async function logout() {
    localStorage.removeItem(OPERATOR_KEY);
    await signOut(auth);
    window.location.href = "/index.html";
}

// Espera o Firebase dizer se tem alguém logado (ele demora um instante ao abrir a página)
export function waitForUser() {
    return new Promise(resolve => {
        const unsubscribe = onAuthStateChanged(auth, user => {
            unsubscribe();
            resolve(user);
        });
    });
}

// Usado no topo das páginas protegidas: sem login, volta para a tela de login
export async function requireLogin() {
    const user = await waitForUser();

    if (!user || !getOperator()) {
        window.location.href = "/index.html";
        // Promessa que nunca termina: a página para aqui enquanto redireciona
        return new Promise(() => {});
    }

    return user;
}

// Faz uma chamada para a API já mandando o token do Firebase no cabeçalho.
// Exemplo: await apiRequest("/testes?status=FALHA")
export async function apiRequest(path, options = {}) {
    const headers = {
        "Content-Type": "application/json"
    };

    const user = auth.currentUser;

    if (user) {
        // O token do Firebase vale 1 hora; o getIdToken() já renova sozinho quando precisa
        const token = await user.getIdToken();
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers
    });

    // Algumas respostas de erro (ex.: rota que não existe) não vêm em JSON
    let data = null;

    try {
        data = await response.json();
    } catch {
        data = null;
    }

    // Token inválido ou expirado: o backend responde 401, então pedimos login de novo
    if (response.status === 401 && user) {
        await logout();
        return;
    }

    // O backend sempre manda os erros como { message: "..." }.
    // error.status guarda o código (ex.: 404 = rota ainda não criada no backend)
    if (!response.ok) {
        const error = new Error(data?.message || (response.status === 404
            ? "Esta função ainda não existe no backend"
            : "Erro ao falar com o servidor"));
        error.status = response.status;
        throw error;
    }

    return data;
}
