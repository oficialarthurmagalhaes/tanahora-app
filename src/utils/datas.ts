// Funções de data/hora. Datas são guardadas como texto "AAAA-MM-DD"
// (no fuso do aparelho) e horários como "HH:MM".

const pad = (n: number) => String(n).padStart(2, "0");

export function dataIso(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function hoje(): string {
  return dataIso(new Date());
}

export function somarDias(iso: string, dias: number): string {
  const d = deIso(iso);
  d.setDate(d.getDate() + dias);
  return dataIso(d);
}

export function deIso(iso: string, hora = "00:00"): Date {
  const [a, m, d] = iso.split("-").map(Number);
  const [h, min] = hora.split(":").map(Number);
  return new Date(a, m - 1, d, h || 0, min || 0, 0, 0);
}

export function diffDias(a: string, b: string): number {
  return Math.round((deIso(b).getTime() - deIso(a).getTime()) / 86400000);
}

/** "2026-12-04" -> "04/12/2026" */
export function formatarData(iso?: string): string {
  if (!iso) return "";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

/** "04/12/2026" -> "2026-12-04" (ou null se inválida) */
export function lerDataBr(texto: string): string | null {
  const m = texto.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [, d, mes, a] = m.map(Number) as unknown as number[];
  const data = new Date(a, mes - 1, d);
  if (data.getFullYear() !== a || data.getMonth() !== mes - 1 || data.getDate() !== d) return null;
  return dataIso(data);
}

/** Aplica a máscara DD/MM/AAAA enquanto o usuário digita */
export function mascaraData(texto: string): string {
  const n = texto.replace(/\D/g, "").slice(0, 8);
  if (n.length <= 2) return n;
  if (n.length <= 4) return `${n.slice(0, 2)}/${n.slice(2)}`;
  return `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}`;
}

export function horaAtual(d: Date = new Date()): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function minutosDoDia(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

export function deMinutos(min: number): string {
  const t = ((min % 1440) + 1440) % 1440;
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
}

const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "quinta-feira, 4 de dezembro" */
export function dataPorExtenso(iso: string): string {
  const d = deIso(iso);
  return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

export function saudacao(d: Date = new Date()): string {
  const h = d.getHours();
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}

export function primeiroNome(nome?: string): string {
  return (nome ?? "").trim().split(/\s+/)[0] ?? "";
}
