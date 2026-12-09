// Lógica del calendario, sin React. Fechas como "AAAA-MM-DD", que se comparan como texto.

export const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
/** 4 → 'Abril'; vacío si no hay mes. */
export const nombreMes = (mes: number | null | undefined) => {
  const n = mes ? MESES[mes - 1] : undefined;
  return n ? n[0].toUpperCase() + n.slice(1) : mes ? String(mes) : '';
};

export const DIAS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

export type Mes = { anio: number; mes: number }; // mes: 0 = enero

const dos = (n: number) => String(n).padStart(2, '0');

export const aIso = (anio: number, mes: number, dia: number) => `${anio}-${dos(mes + 1)}-${dos(dia)}`;

export const hoyIso = () => {
  const d = new Date();
  return aIso(d.getFullYear(), d.getMonth(), d.getDate());
};

export const mesDe = (iso: string): Mes => ({ anio: Number(iso.slice(0, 4)), mes: Number(iso.slice(5, 7)) - 1 });

export function moverMes({ anio, mes }: Mes, cuantos: number): Mes {
  const n = anio * 12 + mes + cuantos;
  return { anio: Math.floor(n / 12), mes: ((n % 12) + 12) % 12 };
}

/** Semanas del mes, de lunes a domingo. null = celda vacía. */
export function semanas({ anio, mes }: Mes): (number | null)[][] {
  const vacias = (new Date(anio, mes, 1).getDay() + 6) % 7;
  const dias = new Date(anio, mes + 1, 0).getDate();
  const celdas: (number | null)[] = [
    ...Array<null>(vacias).fill(null),
    ...Array.from({ length: dias }, (_, i) => i + 1),
  ];
  while (celdas.length % 7) celdas.push(null);
  return Array.from({ length: celdas.length / 7 }, (_, i) => celdas.slice(i * 7, i * 7 + 7));
}
