import type { Medicamento } from "../types/medicamento";

export interface Horario {
  hora: number;
  minuto: number;
}

export const INTERVALOS_HORAS = [4, 6, 8, 12, 24] as const;

/**
 * Lê um horário digitado pelo usuário.
 * Aceita "8", "8h", "08:00", "12:00h", "8h30", "0830".
 */
export function parseHorario(texto: string): Horario | null {
  const limpo = texto.trim().toLowerCase().replace(/\s/g, "");
  let match = limpo.match(/^(\d{1,2})(?:[:h](\d{2})?h?)?$/);
  if (!match) {
    match = limpo.match(/^(\d{2})(\d{2})$/);
  }
  if (!match) return null;
  const hora = Number(match[1]);
  const minuto = match[2] ? Number(match[2]) : 0;
  if (hora > 23 || minuto > 59) return null;
  return { hora, minuto };
}

/** Lê o intervalo em horas de um número ou de um texto como "De 8 em 8 horas". */
export function parseIntervaloHoras(valor: unknown): number | null {
  if (typeof valor === "number" && valor > 0) return valor;
  if (typeof valor === "string") {
    const texto = valor.toLowerCase();
    if (/(1|uma)\s*vez\s*ao\s*dia|diári|24/.test(texto)) return 24;
    const match = texto.match(/(\d{1,2})/);
    if (match) {
      const horas = Number(match[1]);
      if (horas > 0 && horas <= 24) return horas;
    }
  }
  return null;
}

export function formatarHorario({ hora, minuto }: Horario): string {
  return `${String(hora).padStart(2, "0")}:${String(minuto).padStart(2, "0")}`;
}

export function formatarIntervalo(horas: number): string {
  if (horas >= 24) return "1 vez ao dia";
  return `De ${horas} em ${horas} horas`;
}

/** Formata o que foi digitado no campo de horário, ex.: "830" -> "8:30", "0830" -> "08:30". */
export function mascararHorario(texto: string): string {
  const digitos = texto.replace(/\D/g, "").slice(0, 4);
  if (digitos.length <= 2) return digitos;
  return `${digitos.slice(0, digitos.length - 2)}:${digitos.slice(-2)}`;
}

/** Todos os horários de dose de um dia, em ordem, a partir do horário da primeira dose. */
export function horariosDoDia(horario: string, intervaloHoras: number): Horario[] {
  const inicio = parseHorario(horario);
  if (!inicio) return [];
  const intervalo = intervaloHoras > 0 && intervaloHoras < 24 ? intervaloHoras : 24;
  const doses = Math.max(1, Math.floor(24 / intervalo));
  const lista: Horario[] = [];
  for (let i = 0; i < doses; i++) {
    const minutos = (inicio.hora * 60 + inicio.minuto + i * intervalo * 60) % (24 * 60);
    lista.push({ hora: Math.floor(minutos / 60), minuto: minutos % 60 });
  }
  return lista.sort((a, b) => a.hora * 60 + a.minuto - (b.hora * 60 + b.minuto));
}

/** Data e hora da próxima dose do medicamento a partir de `agora`. */
export function proximaDose(med: Medicamento, agora: Date = new Date()): Date | null {
  const horarios = horariosDoDia(med.horario, med.intervaloHoras);
  if (horarios.length === 0) return null;
  for (const { hora, minuto } of horarios) {
    const data = new Date(agora);
    data.setHours(hora, minuto, 0, 0);
    if (data.getTime() >= agora.getTime()) return data;
  }
  const amanha = new Date(agora);
  amanha.setDate(amanha.getDate() + 1);
  amanha.setHours(horarios[0].hora, horarios[0].minuto, 0, 0);
  return amanha;
}

/** O medicamento cuja próxima dose vem primeiro. */
export function proximaDoseGeral(
  meds: Medicamento[],
  agora: Date = new Date()
): { medicamento: Medicamento; quando: Date } | null {
  let melhor: { medicamento: Medicamento; quando: Date } | null = null;
  for (const medicamento of meds) {
    const quando = proximaDose(medicamento, agora);
    if (quando && (!melhor || quando < melhor.quando)) {
      melhor = { medicamento, quando };
    }
  }
  return melhor;
}
