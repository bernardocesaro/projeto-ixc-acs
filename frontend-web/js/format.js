// Funções de formatação usadas pela Grid e pelo Dashboard,
// para as duas telas mostrarem os dados do mesmo jeito.

// Status do banco → texto e cor mostrados na tela (igual ao protótipo)
export const STATUS_INFO = {
    SUCESSO: { label: "Estável", className: "badge-ok",   color: "#00D68F" },
    ALERTA:  { label: "Atenção", className: "badge-warn", color: "#FFB020" },
    FALHA:   { label: "Crítico", className: "badge-err",  color: "#FF4D4D" },
    ERRO:    { label: "Erro",    className: "badge-err",  color: "#3D4F72" }
};

export const ORIGIN_LABEL = {
    MANUAL: "Manual",
    REMOTO: "Remoto"
};

export function getStatusInfo(status) {
    return STATUS_INFO[status] || { label: status, className: "badge-err", color: "#FF4D4D" };
}

export function formatTime(isoDate) {
    return new Date(isoDate).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function formatDateTime(isoDate) {
    return new Date(isoDate).toLocaleDateString("pt-BR") + " " + formatTime(isoDate);
}

// Mostra "—" quando o valor não foi coletado (campo vazio no banco)
export function formatValue(value, unit) {
    if (value === null || value === undefined) {
        return "—";
    }
    return `${value}${unit}`;
}

// Escolhe a cor do número: verde (bom), amarelo (atenção) ou vermelho (ruim).
// Os limites são os mesmos usados no protótipo.
export function colorClass(value, goodLimit, warnLimit, higherIsBetter = false) {
    if (value === null || value === undefined) {
        return "text-muted-ixc";
    }
    if (higherIsBetter) {
        if (value > goodLimit) return "value-ok";
        if (value > warnLimit) return "value-warn";
        return "value-err";
    }
    if (value < goodLimit) return "value-ok";
    if (value < warnLimit) return "value-warn";
    return "value-err";
}

// Atalhos com os limites de cada medida
export const pingClass   = value => colorClass(value, 50, 100);
export const jitterClass = value => colorClass(value, 10, 20);
export const lossClass   = value => colorClass(value, 0.01, 5);
export const signalClass = value => colorClass(value, -70, -78, true);

export function getClientName(test) {
    return test.device?.client?.name || "—";
}

export function getDeviceName(test) {
    return test.device?.model || test.device?.macAddress || "—";
}
