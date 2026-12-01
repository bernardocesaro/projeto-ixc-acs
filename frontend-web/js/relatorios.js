// Relatórios: gera um resumo dos testes filtrados e exporta em PDF (impressão) ou CSV.
// Os dados vêm do mesmo GET /testes da grid (data e status vão para o backend;
// cliente e tipo de teste são filtrados aqui na tela).
import { requireLogin, apiRequest, getOperator } from "./api.js";
import { renderLayout } from "./layout.js";
import {
    ORIGIN_LABEL, getStatusInfo, formatDateTime, pingClass, getClientName, getDeviceName
} from "./format.js";

await requireLogin();
renderLayout("relatorios", "Relatórios", "Gere e exporte relatórios consolidados");

const reportForm    = document.querySelector("#reportForm");
const startDate     = document.querySelector("#startDate");
const endDate       = document.querySelector("#endDate");
const clientSelect  = document.querySelector("#clientSelect");
const statusSelect  = document.querySelector("#statusSelect");
const originSelect  = document.querySelector("#originSelect");
const pdfButton     = document.querySelector("#pdfButton");
const csvButton     = document.querySelector("#csvButton");
const reportPreview = document.querySelector("#reportPreview");

// Testes do último relatório gerado (usados na exportação CSV)
let reportTests = [];

// ---------- Funções de apoio ----------

function average(values) {
    const valid = values.filter(value => value !== null && value !== undefined);

    if (valid.length === 0) {
        return null;
    }

    return valid.reduce((total, value) => total + value, 0) / valid.length;
}

function formatDateBR(isoDate) {
    // "2026-11-29" → "29/11/2026"
    return isoDate.split("-").reverse().join("/");
}

function describePeriod() {
    if (startDate.value && endDate.value) return `${formatDateBR(startDate.value)} a ${formatDateBR(endDate.value)}`;
    if (startDate.value)                  return `a partir de ${formatDateBR(startDate.value)}`;
    if (endDate.value)                    return `até ${formatDateBR(endDate.value)}`;
    return "Todo o período";
}

function buildQuery() {
    const params = new URLSearchParams();

    if (startDate.value)    params.append("dataInicio", startDate.value);
    if (endDate.value)      params.append("dataFim", endDate.value);
    if (statusSelect.value) params.append("status", statusSelect.value);

    const query = params.toString();
    return query ? `/testes?${query}` : "/testes";
}

// Preenche a lista de clientes com os nomes que aparecem nos testes
async function loadClientOptions() {
    try {
        const tests   = await apiRequest("/testes");
        const clients = new Map();

        tests.forEach(test => {
            const client = test.device?.client;
            if (client) clients.set(client.id, client.name);
        });

        [...clients.entries()]
            .sort((a, b) => a[1].localeCompare(b[1]))
            .forEach(([id, name]) => {
                clientSelect.innerHTML += `<option value="${id}">${name}</option>`;
            });
    } catch (error) {
        console.error("Falha ao carregar os clientes", error);
    }
}

// ---------- Montagem do relatório ----------

function renderReport(tests) {
    const successCount = tests.filter(test => test.status === "SUCESSO").length;
    const successRate  = tests.length ? `${((successCount / tests.length) * 100).toFixed(1)}%` : "—";
    const avgPing      = average(tests.map(test => test.pingLatencyMs));
    const clientIds    = new Set(tests.map(test => test.device?.client?.id).filter(Boolean));

    const clientName = clientSelect.value
        ? clientSelect.options[clientSelect.selectedIndex].text
        : "Todos os clientes";

    // Clientes com testes em Atenção/Crítico, do pior ping médio para o melhor
    const problemsByClient = new Map();

    tests
        .filter(test => test.status === "ALERTA" || test.status === "FALHA")
        .forEach(test => {
            const name = getClientName(test);
            if (!problemsByClient.has(name)) problemsByClient.set(name, []);
            problemsByClient.get(name).push(test);
        });

    const topClients = [...problemsByClient.entries()]
        .map(([name, clientTests]) => ({
            name,
            ping:     average(clientTests.map(test => test.pingLatencyMs)),
            critical: clientTests.some(test => test.status === "FALHA")
        }))
        .sort((a, b) => (b.ping ?? 0) - (a.ping ?? 0))
        .slice(0, 5);

    const topClientsHtml = topClients.length === 0
        ? `<p class="text-muted-ixc small mb-0">Nenhum cliente em Atenção ou Crítico neste período.</p>`
        : topClients.map(client => `
            <div class="d-flex justify-content-between align-items-center py-2 report-row">
                <span class="fw-semibold small">${client.name}</span>
                <div class="d-flex gap-3 align-items-center">
                    <span class="${pingClass(client.ping)}">${client.ping === null ? "—" : `${Math.round(client.ping)}ms`}</span>
                    <span class="status-badge ${client.critical ? "badge-err" : "badge-warn"}">${client.critical ? "Crítico" : "Atenção"}</span>
                </div>
            </div>
        `).join("");

    const rowsHtml = tests.map(test => {
        const status = getStatusInfo(test.status);
        return `
            <tr>
                <td>T-${test.id}</td>
                <td>${getClientName(test)}</td>
                <td>${getDeviceName(test)}</td>
                <td>${formatDateTime(test.startedAt)}</td>
                <td>${test.pingLatencyMs ?? "—"}</td>
                <td>${test.packetLossPercent ?? "—"}</td>
                <td>${status.label}</td>
                <td>${ORIGIN_LABEL[test.origin] || test.origin}</td>
            </tr>
        `;
    }).join("");

    const operator = getOperator();

    reportPreview.innerHTML = `
        <div class="d-flex justify-content-between align-items-center pb-3 mb-3 report-row">
            <div class="brand">
                <span class="brand-ixc">IXC</span>
                <span class="brand-divider"></span>
                <span class="brand-acs">ACS</span>
            </div>
            <span class="text-muted-ixc small">
                Gerado em ${new Date().toLocaleString("pt-BR")} por ${operator?.name || "operador"}
            </span>
        </div>

        <h2 class="h5 fw-bold mb-1">Relatório de Diagnóstico de Conexão</h2>
        <p class="text-muted-ixc small mb-4">Período: ${describePeriod()} · ${clientName}</p>

        <div class="row g-2 mb-4">
            <div class="col-6 col-md-3"><div class="summary-box"><p>Total de Testes</p><strong>${tests.length}</strong></div></div>
            <div class="col-6 col-md-3"><div class="summary-box"><p>Taxa de Sucesso</p><strong>${successRate}</strong></div></div>
            <div class="col-6 col-md-3"><div class="summary-box"><p>Ping Médio</p><strong>${avgPing === null ? "—" : `${Math.round(avgPing)}ms`}</strong></div></div>
            <div class="col-6 col-md-3"><div class="summary-box"><p>Clientes Testados</p><strong>${clientIds.size}</strong></div></div>
        </div>

        <div class="summary-box mb-4">
            <p class="fw-semibold" style="letter-spacing: 0.5px;">TOP CLIENTES COM ATENÇÃO</p>
            ${topClientsHtml}
        </div>

        <p class="filter-label">TESTES DO PERÍODO (${tests.length})</p>
        <div class="table-responsive">
            <table class="table table-ixc table-sm mb-0">
                <thead>
                    <tr><th>ID</th><th>Cliente</th><th>Dispositivo</th><th>Data/Hora</th><th>Ping (ms)</th><th>Perda (%)</th><th>Status</th><th>Tipo</th></tr>
                </thead>
                <tbody>${rowsHtml || `<tr><td colspan="8" class="text-muted-ixc">Nenhum teste.</td></tr>`}</tbody>
            </table>
        </div>
    `;
}

// ---------- Exportação CSV ----------

// Coloca o valor entre aspas quando tem ; ou aspas (para não quebrar as colunas)
function csvValue(value) {
    const text = value === null || value === undefined ? "" : String(value);
    return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function exportCsv() {
    const header = [
        "ID", "Cliente", "Dispositivo", "Data/Hora", "SSID", "Sinal (dBm)", "Frequência (GHz)",
        "Ping (ms)", "Jitter (ms)", "Perda (%)", "Status", "Tipo"
    ];

    const rows = reportTests.map(test => [
        `T-${test.id}`,
        getClientName(test),
        getDeviceName(test),
        formatDateTime(test.startedAt),
        test.ssid,
        test.signalStrengthDbm,
        test.frequencyGhz,
        test.pingLatencyMs,
        test.jitterMs,
        test.packetLossPercent,
        getStatusInfo(test.status).label,
        ORIGIN_LABEL[test.origin] || test.origin
    ]);

    // Ponto e vírgula + "﻿" no começo: o Excel em português abre com as colunas e acentos certos
    const csv = [header, ...rows]
        .map(row => row.map(csvValue).join(";"))
        .join("\n");

    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");

    link.href     = URL.createObjectURL(blob);
    link.download = `relatorio-testes-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();

    URL.revokeObjectURL(link.href);
}

// ---------- Eventos ----------

reportForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    reportPreview.innerHTML = `<p class="text-muted-ixc mb-0">Gerando relatório...</p>`;

    try {
        const tests = await apiRequest(buildQuery());

        // Filtros feitos aqui na tela: cliente e tipo de teste
        reportTests = tests.filter(test => {
            const matchesClient = !clientSelect.value || String(test.device?.client?.id) === clientSelect.value;
            const matchesOrigin = !originSelect.value || test.origin === originSelect.value;
            return matchesClient && matchesOrigin;
        });

        renderReport(reportTests);

        pdfButton.disabled = false;
        csvButton.disabled = reportTests.length === 0;
    } catch (error) {
        console.error("Falha ao gerar o relatório", error);
        reportPreview.innerHTML = `<p class="feedback-error mb-0">${
            error.message === "Failed to fetch"
                ? "Não foi possível conectar ao servidor. O backend está rodando?"
                : error.message
        }</p>`;
    }
});

// PDF: usa a impressão do navegador, que tem a opção "Salvar como PDF".
// O CSS de impressão (style.css) esconde o menu e os filtros.
pdfButton.addEventListener("click", () => {
    window.print();
});

csvButton.addEventListener("click", () => {
    exportCsv();
});

loadClientOptions();
