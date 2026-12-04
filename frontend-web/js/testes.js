// Grid de Testes: lista os testes do provedor do operador (GET /testes).
// A grid é somente leitura: não existe botão de editar nem de excluir.
import { requireLogin, apiRequest } from "./api.js";
import { renderLayout } from "./layout.js";
import {
    ORIGIN_LABEL, getStatusInfo, formatDateTime, formatValue,
    pingClass, jitterClass, lossClass, signalClass, getClientName, getDeviceName
} from "./format.js";

await requireLogin();
renderLayout("testes", "Grid de Testes", "Carregando registros...");

const filtersForm  = document.querySelector("#filtersForm");
const clientSearch = document.querySelector("#clientSearch");
const startDate    = document.querySelector("#startDate");
const endDate      = document.querySelector("#endDate");
const statusSelect = document.querySelector("#statusSelect");
const clearButton  = document.querySelector("#clearButton");
const testsTable   = document.querySelector("#testsTable");
const tableFooter  = document.querySelector("#tableFooter");
const subtitle     = document.querySelector("#topbarSubtitle");

// Testes que vieram do backend (a busca por nome e a ordenação usam esta lista)
let tests = [];

// Coluna e direção da ordenação atual
let sortField     = "startedAt";
let sortAscending = false;

// Valor usado para ordenar cada coluna
function getSortValue(test, field) {
    if (field === "client") return test.device?.client?.name || "";
    if (field === "device") return test.device?.model || "";
    return test[field] ?? "";
}

// ---------- Busca no backend ----------

// Monta a URL com os filtros preenchidos, ex.: /testes?status=FALHA&dataInicio=2026-11-01
function buildQuery() {
    const params = new URLSearchParams();

    if (startDate.value)    params.append("dataInicio", startDate.value);
    if (endDate.value)      params.append("dataFim", endDate.value);
    if (statusSelect.value) params.append("status", statusSelect.value);

    const query = params.toString();
    return query ? `/testes?${query}` : "/testes";
}

async function loadTests() {
    tableFooter.textContent = "Carregando...";

    try {
        tests = await apiRequest(buildQuery());
        renderTable();
    } catch (error) {
        console.error("Falha ao buscar os testes", error);
        tests = [];
        testsTable.innerHTML = "";
        tableFooter.textContent = error.message === "Failed to fetch"
            ? "Não foi possível conectar ao servidor. O backend está rodando?"
            : error.message;
    }
}

// ---------- Montagem da tabela ----------

function renderTable() {
    // Filtro por nome do cliente (feito aqui na tela, sobre os testes já carregados)
    const search = clientSearch.value.trim().toLowerCase();

    const visibleTests = tests
        .filter(test => getClientName(test).toLowerCase().includes(search))
        .sort((a, b) => {
            const valueA = getSortValue(a, sortField);
            const valueB = getSortValue(b, sortField);

            if (valueA < valueB) return sortAscending ? -1 : 1;
            if (valueA > valueB) return sortAscending ? 1 : -1;
            return 0;
        });

    testsTable.innerHTML = "";

    if (visibleTests.length === 0) {
        testsTable.innerHTML = `
            <tr>
                <td colspan="12" class="text-center text-muted-ixc py-4">Nenhum teste encontrado com esses filtros.</td>
            </tr>
        `;
    }

    visibleTests.forEach(test => {
        const status = getStatusInfo(test.status);
        const row    = document.createElement("tr");

        row.innerHTML = `
            <td class="value-id">T-${test.id}</td>
            <td class="fw-semibold">${getClientName(test)}</td>
            <td class="text-muted-ixc">${getDeviceName(test)}</td>
            <td class="text-muted-ixc">${formatDateTime(test.startedAt)}</td>
            <td class="text-muted-ixc">${test.ssid || "—"}</td>
            <td class="${signalClass(test.signalStrengthDbm)}">${formatValue(test.signalStrengthDbm, "")}</td>
            <td class="text-muted-ixc">${formatValue(test.frequencyGhz, " GHz")}</td>
            <td class="${pingClass(test.pingLatencyMs)}">${formatValue(test.pingLatencyMs, "ms")}</td>
            <td class="${jitterClass(test.jitterMs)}">${formatValue(test.jitterMs, "ms")}</td>
            <td class="${lossClass(test.packetLossPercent)}">${formatValue(test.packetLossPercent, "%")}</td>
            <td><span class="status-badge ${status.className}">${status.label}</span></td>
            <td class="text-muted-ixc">${ORIGIN_LABEL[test.origin] || test.origin}</td>
        `;

        testsTable.appendChild(row);
    });

    tableFooter.textContent = `Exibindo ${visibleTests.length} de ${tests.length} registros`;
    subtitle.textContent    = `${tests.length} registros · Atualizado às ${new Date().toLocaleTimeString("pt-BR")}`;

    updateSortIcons();
}

// Mostra a setinha ▲/▼ na coluna que está ordenando
function updateSortIcons() {
    document.querySelectorAll("th[data-sort]").forEach(th => {
        th.classList.remove("sort-asc", "sort-desc");

        if (th.dataset.sort === sortField) {
            th.classList.add(sortAscending ? "sort-asc" : "sort-desc");
        }
    });
}

// ---------- Eventos ----------

// "Filtrar": busca de novo no backend com data e status
filtersForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    await loadTests();
});

// Digitar o nome do cliente filtra na hora, sem chamar o backend
clientSearch.addEventListener("input", () => {
    renderTable();
});

clearButton.addEventListener("click", async () => {
    filtersForm.reset();
    await loadTests();
});

// Clicar no título da coluna ordena; clicar de novo inverte a ordem
document.querySelectorAll("th[data-sort]").forEach(th => {
    th.addEventListener("click", () => {
        if (sortField === th.dataset.sort) {
            sortAscending = !sortAscending;
        } else {
            sortField     = th.dataset.sort;
            sortAscending = true;
        }
        renderTable();
    });
});

loadTests();
