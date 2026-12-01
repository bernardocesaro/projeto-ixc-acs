// Funções de formatação usadas nas telas

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  );
}

// Hora no formato 14:30
export function formatTime(isoDate) {
  return new Date(isoDate).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

// "Hoje, 14:30", "Ontem, 20:45" ou "29/05/2026 · 08:30"
export function formatRelativeDateTime(isoDate) {
  const date = new Date(isoDate);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (isSameDay(date, today)) return `Hoje, ${formatTime(isoDate)}`;
  if (isSameDay(date, yesterday)) return `Ontem, ${formatTime(isoDate)}`;
  return `${date.toLocaleDateString('pt-BR')} · ${formatTime(isoDate)}`;
}

// Valor com unidade, ou "—" quando o aparelho não informa
export function formatValue(value, unit) {
  if (value == null) return '—';
  return unit === '%' ? `${value}%` : `${value} ${unit}`;
}
