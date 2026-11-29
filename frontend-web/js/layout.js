// Menu lateral e cabeçalho que se repetem em todas as páginas protegidas.
// Cada página só tem um <aside id="sidebar"> e um <header id="topbar"> vazios,
// e chama renderLayout() para preencher os dois. Assim o menu fica num lugar só.
import { getOperator, logout } from "./api.js";

// Itens do menu, na mesma ordem do protótipo.
// "ready: false" = tela ainda não feita (aparece desabilitada)
const MENU_ITEMS = [
    { key: "dashboard", label: "Dashboard",         icon: "bi-grid-1x2",       href: "dashboard.html", ready: true  },
    { key: "testes",    label: "Grid de Testes",    icon: "bi-table",          href: "testes.html",    ready: true  },
    { key: "remoto",    label: "Teste Remoto",      icon: "bi-broadcast",      href: "remoto.html",    ready: true  },
    { key: "relatorios",label: "Relatórios",        icon: "bi-file-earmark-text", href: "relatorios.html", ready: true },
    { key: "logs",      label: "Logs de Auditoria", icon: "bi-journal-text",   href: "logs.html",      ready: true  }
];

// Pega as iniciais do nome para o avatar (ex.: "Administrador Teste" → "AT")
function getInitials(name) {
    return name
        .split(" ")
        .slice(0, 2)
        .map(part => part[0])
        .join("")
        .toUpperCase();
}

export function renderLayout(activeKey, title, subtitle) {
    const sidebar  = document.querySelector("#sidebar");
    const topbar   = document.querySelector("#topbar");
    const operator = getOperator() || { name: "Operador", accessLevel: "" };

    const menuHtml = MENU_ITEMS.map(item => {
        const activeClass   = item.key === activeKey ? "active" : "";
        const disabledClass = item.ready ? "" : "disabled";

        return `
            <a class="sidebar-link ${activeClass} ${disabledClass}" href="${item.href}">
                <i class="bi ${item.icon}"></i>
                <span>${item.label}</span>
                ${item.ready ? "" : `<small class="ms-auto">em breve</small>`}
            </a>
        `;
    }).join("");

    sidebar.innerHTML = `
        <div class="sidebar-brand">
            <div class="brand">
                <span class="brand-ixc">IXC</span>
                <span class="brand-divider"></span>
                <span class="brand-acs">ACS</span>
            </div>
            <p class="sidebar-caption">PAINEL DO OPERADOR</p>
        </div>

        <nav class="sidebar-nav">${menuHtml}</nav>

        <div class="sidebar-user">
            <div class="avatar">${getInitials(operator.name)}</div>
            <div class="flex-grow-1 text-truncate">
                <p class="mb-0 small fw-semibold text-truncate">${operator.name}</p>
                <p class="mb-0 text-muted-ixc" style="font-size: 11px;">${operator.accessLevel}</p>
            </div>
            <button id="logoutButton" class="btn btn-sm btn-link text-muted-ixc" title="Sair">
                <i class="bi bi-box-arrow-right"></i>
            </button>
        </div>
    `;

    topbar.innerHTML = `
        <div>
            <h1 class="topbar-title">${title}</h1>
            <p class="topbar-subtitle" id="topbarSubtitle">${subtitle || ""}</p>
        </div>
        <div class="avatar">${getInitials(operator.name)}</div>
    `;

    document.querySelector("#logoutButton").addEventListener("click", () => {
        logout();
    });
}
