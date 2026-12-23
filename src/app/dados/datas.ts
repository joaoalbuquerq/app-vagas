/** Datas sem horário são texto AAAA-MM-DD no fuso da pessoa. */
const dois = (n: number) => String(n).padStart(2, '0');

export const paraData = (d: Date) =>
  `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
export const paraHora = (d: Date) => `${dois(d.getHours())}:${dois(d.getMinutes())}`;

const emUtc = (data: string) => {
  const [a, m, d] = data.split('-').map(Number);
  return Date.UTC(a, m - 1, d);
};

export const diasEntre = (de: string, ate: string) =>
  Math.round((emUtc(ate) - emUtc(de)) / 86_400_000);

export const somarDias = (data: string, dias: number) =>
  new Date(emUtc(data) + dias * 86_400_000).toISOString().slice(0, 10);

export const ehData = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

const formato = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('pt-BR', { ...o, timeZone: 'UTC' });
  return (data: string) => f.format(emUtc(data));
};

const diaMes = formato({ day: 'numeric', month: 'short' });
const semana = formato({ weekday: 'short' });

/** "12 dez" */
export const curta = (d: string) => diaMes(d).replace(' de ', ' ').replace('.', '');
/** "12 de dezembro" */
export const extensa = formato({ day: 'numeric', month: 'long' });

export const dias = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);

/** "hoje", "amanhã", "ter, 29 dez" */
export function relativa(d: string, hoje: string) {
  const n = diasEntre(hoje, d);
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n === -1) return 'ontem';
  return `${semana(d).replace('.', '')}, ${curta(d)}`;
}

export const comHora = (texto: string, hora: string) => (hora ? `${texto} às ${hora}` : texto);
