// Fechas. En el backend van como "AAAA-MM-DD" (ISO), que se comparan como texto.

export const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];
/** 4 → 'Abril'; vacío si no hay mes. */
export const nombreMes = (mes) => {
  const n = mes ? MESES[mes - 1] : undefined;
  return n ? n[0].toUpperCase() + n.slice(1) : mes ? String(mes) : '';
};

const dos = (n) => String(n).padStart(2, '0');

/** Fecha de hoy como AAAA-MM-DD (hora local). */
export const hoyIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
};

/** "2026-10-01" → "01/10/2026" */
export function isoADmy(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return a && m && d ? `${d}/${m}/${a}` : iso;
}

/** "01/10/2026" → "2026-10-01", o null si no es una fecha válida. */
export function dmyAIso(texto) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim());
  if (!m) return null;
  const [, d, mes, a] = m.map(Number);
  const f = new Date(a, mes - 1, d);
  if (f.getFullYear() !== a || f.getMonth() !== mes - 1 || f.getDate() !== d) return null;
  return `${a}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** "2026-11-27T00:47:06.37" → "27/11/2026 00:47" */
export function formatearFecha(iso) {
  if (!iso) return 'Nunca';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dos = (n) => String(n).padStart(2, '0');
  return `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}
