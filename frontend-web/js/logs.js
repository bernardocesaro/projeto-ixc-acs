// Logs de Auditoria: lista as ações dos operadores do provedor (tabela logs_acoes).
// Somente leitura: a tabela não aceita UPDATE nem DELETE.
//
// Rota usada (ver ROTAS-BACKEND.md):
//   GET /logs?dataInicio=AAAA-MM-DD&dataFim=AAAA-MM-DD&acao=LOGIN
import { requireLogin, apiRequest } from "./api.js";
import { renderLayout } from "./layout.js";
import { formatDateTime } from "./format.js";

await requireLogin();
renderLayout("logs", "Logs de Auditoria", "Registro imutável de todas as ações dos operadores");

const filtersForm  = document.querySelector("#filtersForm");
const startDate    = document.querySelector("#startDate");
const endDate      = document.querySelector("#endDate");
const actionSelect = document.querySelector("#actionSelect");
const csvButton    = document.querySelector("#csvButton");
const logsTable    = document.querySelector("#logsTable");
const tableFooter  = document.querySelector("#tableFooter");

// Nome do campo "acao" no banco → texto amigável na tela
const ACTION_LABEL = {
    LOGIN:                "Login",
    LOGIN_FALHA:          "Falha de login",
    CONSULTA_TESTES:      "Consulta de testes",
    DISPARO_TESTE_REMOTO: "Teste remoto",
    RELATORIO_GERADO:     "Gerou relatório"
};

// Nomes dos filtros que aparecem em "details" → texto amigável
const DETAIL_LABEL = {
    clienteId:  "Cliente",
    dataInicio: "De",
    dataFim:    "Até",
    status:     "Status",
    total:      "Resultados"
};

let logs = [];

// Preenche o filtro de ações
Object.entries(ACTION_LABEL).forEach(([value, label]) => {
    actionSelect.innerHTML += `<option value="${value}">${label}</option>`;
});

function getActionLabel(action) {
    return ACTION_LABEL[action] || action;
}

// details é um JSON livre: mostramos só os campos preenchidos, ex.: "Status: FALHA · Resultados: 3"
function formatDetails(details) {
    if (!details) {
        return "—";
    }

    const parts = Object.entries(details)
        .filter(([, value]) => value !== null && value !== undefined && value !== "")
        .map(([key, value]) => `${DETAIL_LABEL[key] || key}: ${value}`);

    return parts.length ? parts.join(" · ") : "—";
}

function formatEntity(log) {
    if (!log.affectedEntity) return "—";
    return log.affectedEntityId ? `${log.affectedEntity} #${log.affectedEntityId}` : log.affectedEntity;
}

function buildQuery() {
    const params = new URLSearchParams();

    if (startDate.value)    params.append("dataInicio", startDate.value);
    if (endDate.value)      params.append("dataFim", endDate.value);
    if (actionSelect.value) params.append("acao", actionSelect.value);

    const query = params.toString();
    return query ? `/logs?${query}` : "/logs";
}

async function loadLogs() {
    tableFooter.textContent = "Carregando...";

    try {
        logs = await apiRequest(buildQuery());
        renderTable();
        csvButton.disabled = logs.length === 0;
    } catch (error) {
        console.error("Falha ao buscar os logs", error);
        logs = [];
        logsTable.innerHTML = "";
        csvButton.disabled  = true;

        if (error.message === "Failed to fetch") {
            tableFooter.textContent = "Não foi possível conectar ao servidor. O backend está rodando?";
        } else if (error.status === 404) {
            tableFooter.textContent = "O backend ainda não tem a rota GET /logs. A tela já está pronta para quando ela existir.";
        } else {
            tableFooter.textContent = error.message;
        }
    }
}

function renderTable() {
    if (logs.length === 0) {
        logsTable.innerHTML = `<tr><td colspan="5" class="text-center text-muted-ixc py-4">Nenhuma ação registrada com esses filtros.</td></tr>`;
    } else {
        logsTable.innerHTML = logs.map(log => `
            <tr>
                <td class="text-muted-ixc">${formatDateTime(log.createdAt)}</td>
                <td class="fw-semibold">${log.operator?.name || "—"}</td>
                <td><span class="status-badge badge-pink">${getActionLabel(log.action)}</span></td>
                <td class="text-muted-ixc">${formatEntity(log)}</td>
                <td class="text-muted-ixc">${formatDetails(log.details)}</td>
            </tr>
        `).join("");
    }

    tableFooter.textContent = `${logs.length} registro(s)`;
}

// Exporta os logs filtrados em CSV (abre no Excel)
function exportCsv() {
    const csvValue = value => {
        const text = value === null || value === undefined ? "" : String(value);
        return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };

    const rows = [
        ["Data/Hora", "Operador", "Ação", "Registro", "Detalhes", "IP"],
        ...logs.map(log => [
            formatDateTime(log.createdAt),
            log.operator?.name,
            getActionLabel(log.action),
            formatEntity(log),
            formatDetails(log.details),
            log.sourceIp
        ])
    ];

    const csv  = rows.map(row => row.map(csvValue).join(";")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");

    link.href     = URL.createObjectURL(blob);
    link.download = `logs-auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();

    URL.revokeObjectURL(link.href);
}

filtersForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    await loadLogs();
});

csvButton.addEventListener("click", () => {
    exportCsv();
});

loadLogs();
