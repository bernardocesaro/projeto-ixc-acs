// Dashboard: indicadores e gráficos calculados a partir dos testes da grid (GET /testes).
// Não existe outra fonte de dados: o dashboard sempre mostra o mesmo que a grid.
import { requireLogin, apiRequest } from "./api.js";
import { renderLayout } from "./layout.js";
import {
    STATUS_INFO, getStatusInfo, formatTime, pingClass, getClientName, getDeviceName
} from "./format.js";

await requireLogin();

const today = new Date().toLocaleDateString("pt-BR");
renderLayout("dashboard", "Dashboard", `Visão geral · ${today}`);

const errorBox = document.querySelector("#errorBox");

// Cores do protótipo usadas nos gráficos
const COLORS = {
    pink:   "#E91E8C",
    purple: "#7B3FCE",
    muted:  "#8B9CC8",
    grid:   "rgba(255, 255, 255, 0.06)"
};

// Configuração padrão dos gráficos (texto claro no fundo escuro)
Chart.defaults.color       = COLORS.muted;
Chart.defaults.borderColor = COLORS.grid;
Chart.defaults.font.family = "Inter, Segoe UI, sans-serif";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// ---------- Funções de apoio ----------

function isSameDay(dateA, dateB) {
    return dateA.toDateString() === dateB.toDateString();
}

// Média de uma lista de números, ignorando os valores vazios
function average(values) {
    const valid = values.filter(value => value !== null && value !== undefined);

    if (valid.length === 0) {
        return null;
    }

    const sum = valid.reduce((total, value) => total + value, 0);
    return sum / valid.length;
}

// ---------- Indicadores ----------

function renderKpis(tests) {
    const now       = new Date();
    const yesterday = new Date(now.getTime() - ONE_DAY_MS);

    const todayCount     = tests.filter(test => isSameDay(new Date(test.startedAt), now)).length;
    const yesterdayCount = tests.filter(test => isSameDay(new Date(test.startedAt), yesterday)).length;

    document.querySelector("#kpiToday").textContent    = todayCount;
    document.querySelector("#kpiTodaySub").textContent = `vs. ${yesterdayCount} ontem`;

    // Clientes diferentes (sem repetir) que já fizeram teste
    const clientIds  = new Set(tests.map(test => test.device?.client?.id).filter(Boolean));
    const deviceIds  = new Set(tests.map(test => test.device?.id).filter(Boolean));

    document.querySelector("#kpiClients").textContent    = clientIds.size;
    document.querySelector("#kpiClientsSub").textContent = `${deviceIds.size} dispositivo(s)`;

    // Ping médio só dos testes das últimas 24 horas
    const last24h = tests.filter(test => now - new Date(test.startedAt) <= ONE_DAY_MS);
    const avgPing = average(last24h.map(test => test.pingLatencyMs));

    document.querySelector("#kpiPing").textContent = avgPing === null ? "—" : `${Math.round(avgPing)}ms`;

    // Taxa de sucesso = testes com status SUCESSO / total
    const successCount = tests.filter(test => test.status === "SUCESSO").length;
    const successRate  = tests.length ? (successCount / tests.length) * 100 : null;

    document.querySelector("#kpiSuccess").textContent = successRate === null ? "—" : `${successRate.toFixed(1)}%`;
}

// ---------- Gráficos ----------

// Linha: ping médio de cada hora, nas últimas 24 horas
function renderLatencyChart(tests) {
    const now    = new Date();
    const labels = [];
    const values = [];

    for (let hoursAgo = 23; hoursAgo >= 0; hoursAgo--) {
        const hourStart = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
        hourStart.setMinutes(0, 0, 0);
        const hourEnd = new Date(hourStart.getTime() + 60 * 60 * 1000);

        const testsInHour = tests.filter(test => {
            const startedAt = new Date(test.startedAt);
            return startedAt >= hourStart && startedAt < hourEnd;
        });

        const avgPing = average(testsInHour.map(test => test.pingLatencyMs));

        labels.push(`${String(hourStart.getHours()).padStart(2, "0")}h`);
        values.push(avgPing === null ? null : Math.round(avgPing));
    }

    new Chart(document.querySelector("#latencyChart"), {
        type: "line",
        data: {
            labels,
            datasets: [{
                label:           "Ping médio (ms)",
                data:            values,
                borderColor:     COLORS.pink,
                backgroundColor: "rgba(233, 30, 140, 0.15)",
                fill:            true,
                tension:         0.4,
                spanGaps:        true // liga os pontos mesmo com horas sem teste
            }]
        },
        options: {
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
        }
    });
}

// Barras: quantidade de testes em cada hora de hoje
function renderTestsPerHourChart(tests) {
    const now    = new Date();
    const counts = new Array(24).fill(0);

    tests
        .filter(test => isSameDay(new Date(test.startedAt), now))
        .forEach(test => {
            counts[new Date(test.startedAt).getHours()]++;
        });

    new Chart(document.querySelector("#testsPerHourChart"), {
        type: "bar",
        data: {
            labels: counts.map((_, hour) => `${hour}h`),
            datasets: [{
                label:           "Testes",
                data:            counts,
                backgroundColor: COLORS.purple,
                borderRadius:    4
            }]
        },
        options: {
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales:  { y: { beginAtZero: true, ticks: { precision: 0 } } }
        }
    });
}

// Rosca: quantos testes em cada status, com a legenda em porcentagem
function renderStatusChart(tests) {
    const statuses = Object.keys(STATUS_INFO);
    const counts   = statuses.map(status => tests.filter(test => test.status === status).length);
    const total    = tests.length || 1;

    new Chart(document.querySelector("#statusChart"), {
        type: "doughnut",
        data: {
            labels: statuses.map(status => STATUS_INFO[status].label),
            datasets: [{
                data:            counts,
                backgroundColor: statuses.map(status => STATUS_INFO[status].color),
                borderWidth:     0
            }]
        },
        options: {
            cutout:  "60%",
            plugins: { legend: { display: false } }
        }
    });

    document.querySelector("#statusLegend").innerHTML = statuses.map((status, index) => `
        <div class="d-flex justify-content-between align-items-center mb-1 small">
            <span class="text-muted-ixc">
                <span class="legend-dot" style="background: ${STATUS_INFO[status].color}"></span>
                ${STATUS_INFO[status].label}
            </span>
            <strong>${Math.round((counts[index] / total) * 100)}%</strong>
        </div>
    `).join("");
}

// ---------- Listas ----------

function renderRecentTests(tests) {
    const recentTests = document.querySelector("#recentTests");

    // O backend já devolve do mais novo para o mais antigo
    const lastTests = tests.slice(0, 5);

    if (lastTests.length === 0) {
        recentTests.innerHTML = `<p class="text-muted-ixc small mb-0">Nenhum teste registrado ainda.</p>`;
        return;
    }

    recentTests.innerHTML = lastTests.map(test => {
        const status = getStatusInfo(test.status);
        const ping   = test.pingLatencyMs ?? null;

        return `
            <div class="recent-item">
                <div class="d-flex align-items-center gap-3">
                    <span class="legend-dot" style="background: ${status.color}"></span>
                    <div>
                        <p class="mb-0 small fw-semibold">${getClientName(test)}</p>
                        <p class="mb-0 text-muted-ixc" style="font-size: 11px;">${getDeviceName(test)} · ${formatTime(test.startedAt)}</p>
                    </div>
                </div>
                <div class="d-flex align-items-center gap-3">
                    <span class="${pingClass(ping)}">${ping === null ? "—" : `${ping}ms`}</span>
                    <span class="status-badge ${status.className}">${status.label}</span>
                </div>
            </div>
        `;
    }).join("");
}

// Alertas: testes das últimas 24h com ping >= 100ms ou perda >= 5%
function renderAlerts(tests) {
    const alertsList = document.querySelector("#alertsList");
    const now        = new Date();

    const alerts = tests
        .filter(test => now - new Date(test.startedAt) <= ONE_DAY_MS)
        .filter(test => test.pingLatencyMs >= 100 || test.packetLossPercent >= 5);

    if (alerts.length === 0) {
        alertsList.innerHTML = `<p class="text-muted-ixc small mb-0">Nenhum alerta nas últimas 24 horas.</p>`;
        return;
    }

    alertsList.innerHTML = alerts.slice(0, 4).map(test => {
        const problems = [];

        if (test.pingLatencyMs >= 100)     problems.push(`ping crítico: ${test.pingLatencyMs}ms`);
        if (test.packetLossPercent >= 5)   problems.push(`perda de pacotes: ${test.packetLossPercent}%`);

        return `
            <p class="text-muted-ixc small mb-2">
                <strong class="text-white">${getClientName(test)}</strong> com ${problems.join(" e ")}
            </p>
        `;
    }).join("");
}

// ---------- Carregamento ----------

async function loadDashboard() {
    try {
        const tests = await apiRequest("/testes");

        renderKpis(tests);
        renderLatencyChart(tests);
        renderTestsPerHourChart(tests);
        renderStatusChart(tests);
        renderRecentTests(tests);
        renderAlerts(tests);
    } catch (error) {
        console.error("Falha ao carregar o dashboard", error);
        errorBox.classList.remove("d-none");
        errorBox.textContent = error.message === "Failed to fetch"
            ? "Não foi possível conectar ao servidor. O backend está rodando?"
            : error.message;
    }
}

loadDashboard();
