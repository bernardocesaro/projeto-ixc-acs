// Teste Remoto: o operador escolhe um cliente e pede um teste no celular dele.
// O teste só roda depois que o cliente autorizar no app (regra de negócio).
//
// Rotas usadas (ver ROTAS-BACKEND.md):
//   GET  /testes          → lista de clientes (por enquanto, tirada dos testes)
//   POST /testes/remoto   → cria o pedido { clienteId }
//   GET  /testes/remoto   → histórico de pedidos e status da autorização
import { requireLogin, apiRequest } from "./api.js";
import { renderLayout } from "./layout.js";
import { getStatusInfo, formatDateTime } from "./format.js";

await requireLogin();
renderLayout("remoto", "Teste Remoto", "Solicite diagnósticos remotamente com autorização do cliente");

const clientSearch = document.querySelector("#clientSearch");
const clientList   = document.querySelector("#clientList");
const requestPanel = document.querySelector("#requestPanel");
const historyList  = document.querySelector("#historyList");

// Situação do pedido (status da tabela autorizacoes_teste_remoto)
const AUTHORIZATION_INFO = {
    PENDENTE:   { label: "Aguardando", className: "badge-warn" },
    AUTORIZADO: { label: "Autorizado", className: "badge-ok"   },
    RECUSADO:   { label: "Recusado",   className: "badge-err"  },
    EXPIRADO:   { label: "Expirado",   className: "badge-err"  }
};

let clients        = [];   // [{ id, name, device, lastTestAt }]
let selectedClient = null;
let pollTimer      = null; // "relógio" que confere o pedido de tempos em tempos

function backendMessage(error) {
    if (error.message === "Failed to fetch") return "Não foi possível conectar ao servidor. O backend está rodando?";
    if (error.status === 404)               return "O backend ainda não tem a rota de teste remoto. A tela já está pronta para quando ela existir.";
    return error.message;
}

// ---------- Clientes ----------

// Por enquanto o backend não tem GET /clientes, então montamos a lista
// com os clientes que aparecem nos testes (com o último aparelho usado)
async function loadClients() {
    try {
        const tests  = await apiRequest("/testes");
        const byId   = new Map();

        // Os testes vêm do mais novo para o mais antigo: o primeiro de cada cliente é o mais recente
        tests.forEach(test => {
            const client = test.device?.client;

            if (client && !byId.has(client.id)) {
                byId.set(client.id, {
                    id:         client.id,
                    name:       client.name,
                    device:     test.device.model || test.device.macAddress,
                    lastTestAt: test.startedAt
                });
            }
        });

        clients = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
        renderClients();
    } catch (error) {
        console.error("Falha ao carregar os clientes", error);
        clientList.innerHTML = `<p class="feedback-error small mb-0">${backendMessage(error)}</p>`;
    }
}

function renderClients() {
    const search  = clientSearch.value.trim().toLowerCase();
    const visible = clients.filter(client => client.name.toLowerCase().includes(search));

    if (visible.length === 0) {
        clientList.innerHTML = `<p class="text-muted-ixc small mb-0">Nenhum cliente encontrado.</p>`;
        return;
    }

    clientList.innerHTML = visible.map(client => `
        <button type="button" class="client-item ${selectedClient?.id === client.id ? "selected" : ""}" data-id="${client.id}">
            <span class="avatar avatar-sm">${client.name[0]}</span>
            <span class="flex-grow-1 text-start">
                <span class="d-block small fw-semibold">${client.name}</span>
                <span class="d-block text-muted-ixc" style="font-size: 11px;">${client.device} · último teste ${formatDateTime(client.lastTestAt)}</span>
            </span>
            <i class="bi bi-chevron-right text-muted-ixc"></i>
        </button>
    `).join("");

    clientList.querySelectorAll(".client-item").forEach(button => {
        button.addEventListener("click", () => {
            selectedClient = clients.find(client => client.id === Number(button.dataset.id));
            stopPolling();
            renderClients();
            renderRequestPanel("idle");
        });
    });
}

// ---------- Painel de solicitação ----------

// state: "idle" (pronto para pedir), "waiting" (aguardando o cliente),
// "done" (autorizado), "refused" (recusado/expirado), "error"
function renderRequestPanel(state, message = "") {
    const clientBox = `
        <div class="summary-box mb-3">
            <p>Cliente selecionado</p>
            <strong class="d-block fs-6">${selectedClient.name}</strong>
            <span class="text-muted-ixc small">${selectedClient.device}</span>
        </div>
    `;

    const states = {
        idle: `
            <div class="notice notice-pink mb-3">
                <i class="bi bi-shield-check"></i>
                <span>O cliente receberá uma notificação e precisará autorizar o teste antes da execução.</span>
            </div>
            <button type="button" id="sendButton" class="btn btn-ixc w-100">
                <i class="bi bi-broadcast"></i> Solicitar Teste Remoto
            </button>
        `,
        waiting: `
            <div class="text-center py-3">
                <div class="spinner-border text-pink mb-2" role="status"></div>
                <p class="fw-bold small mb-1">Aguardando autorização</p>
                <p class="text-muted-ixc small mb-0">Notificação enviada a ${selectedClient.name}</p>
            </div>
        `,
        done: `
            <div class="result-box result-ok">
                <i class="bi bi-check-circle fs-4"></i>
                <div><p class="fw-bold mb-0">Autorizado!</p><p class="small mb-0">${message || "Teste iniciado no dispositivo"}</p></div>
            </div>
        `,
        refused: `
            <div class="result-box result-err">
                <i class="bi bi-x-circle fs-4"></i>
                <div><p class="fw-bold mb-0">${message}</p><p class="small mb-0">Você pode solicitar de novo mais tarde.</p></div>
            </div>
        `,
        error: `<p class="feedback-error small mb-0">${message}</p>`
    };

    requestPanel.innerHTML = clientBox + states[state];

    const sendButton = document.querySelector("#sendButton");

    if (sendButton) {
        sendButton.addEventListener("click", sendRemoteTest);
    }
}

async function sendRemoteTest() {
    renderRequestPanel("waiting");

    try {
        // Cria o pedido. O backend registra a ação no log e avisa o app do cliente
        const request = await apiRequest("/testes/remoto", {
            method: "POST",
            body:   JSON.stringify({ clienteId: selectedClient.id })
        });

        startPolling(request.id);
        loadHistory();
    } catch (error) {
        console.error("Falha ao solicitar o teste remoto", error);
        renderRequestPanel("error", backendMessage(error));
    }
}

// Enquanto não tem Socket.io, confere o pedido a cada 5 segundos (por até 5 minutos)
function startPolling(requestId) {
    stopPolling();

    let attempts = 0;

    pollTimer = setInterval(async () => {
        attempts++;

        if (attempts > 60) {
            stopPolling();
            renderRequestPanel("refused", "O cliente ainda não respondeu");
            return;
        }

        try {
            const history = await apiRequest("/testes/remoto");
            const request = history.find(item => item.id === requestId);

            if (!request || request.status === "PENDENTE") {
                return;
            }

            stopPolling();
            renderHistory(history);

            if (request.status === "AUTORIZADO") {
                renderRequestPanel("done");
            } else {
                renderRequestPanel("refused", request.status === "RECUSADO" ? "O cliente recusou o teste" : "O pedido expirou sem resposta");
            }
        } catch (error) {
            console.error("Falha ao conferir o pedido", error);
        }
    }, 5000);
}

function stopPolling() {
    clearInterval(pollTimer);
    pollTimer = null;
}

// ---------- Histórico ----------

async function loadHistory() {
    try {
        const history = await apiRequest("/testes/remoto");
        renderHistory(history);
    } catch (error) {
        console.error("Falha ao carregar o histórico", error);
        historyList.innerHTML = `<p class="text-muted-ixc small mb-0">${backendMessage(error)}</p>`;
    }
}

function renderHistory(history) {
    if (history.length === 0) {
        historyList.innerHTML = `<p class="text-muted-ixc small mb-0">Nenhum teste remoto solicitado ainda.</p>`;
        return;
    }

    historyList.innerHTML = history.slice(0, 8).map(item => {
        // Quando o teste já rodou, mostra o resultado dele; senão, a situação do pedido
        const badge = item.test
            ? getStatusInfo(item.test.status)
            : (AUTHORIZATION_INFO[item.status] || { label: item.status, className: "badge-err" });

        return `
            <div class="d-flex justify-content-between align-items-center py-2 report-row">
                <div>
                    <p class="small fw-semibold mb-0">${item.client?.name || "—"}</p>
                    <p class="text-muted-ixc mb-0" style="font-size: 11px;">${formatDateTime(item.requestedAt)}</p>
                </div>
                <span class="status-badge ${badge.className}">${badge.label}</span>
            </div>
        `;
    }).join("");
}

// ---------- Eventos ----------

clientSearch.addEventListener("input", () => {
    renderClients();
});

loadClients();
loadHistory();
