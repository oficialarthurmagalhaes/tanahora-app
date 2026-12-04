// Cálculo dos horários de cada remédio a partir do horário inicial,
// do intervalo (frequência) e da duração do tratamento (RF006/RF007).
import type { ComId, Ingestao, Medicamento } from "../types";
import { deIso, deMinutos, diffDias, minutosDoDia, somarDias } from "./datas";

export interface Dose {
  med: ComId<Medicamento>;
  data: string; // "AAAA-MM-DD"
  horario: string; // "HH:MM"
  quando: Date;
  ingestao?: ComId<Ingestao>;
}

/** Lista de horários do dia, ex.: 08:00 de 8/8h -> ["00:00", "08:00", "16:00"] */
export function horariosDoRemedio(med: Pick<Medicamento, "horarioInicial" | "intervaloHoras">): string[] {
  const intervalo = Math.max(1, Math.min(24, Math.round(med.intervaloHoras || 24)));
  const inicio = minutosDoDia(med.horarioInicial || "08:00");
  const vezes = Math.max(1, Math.floor(24 / intervalo));
  const lista = Array.from({ length: vezes }, (_, i) => deMinutos(inicio + i * intervalo * 60));
  return Array.from(new Set(lista)).sort();
}

export function descreverFrequencia(intervaloHoras: number): string {
  if (intervaloHoras >= 24) return "1 vez ao dia";
  const vezes = Math.floor(24 / intervaloHoras);
  return `De ${intervaloHoras} em ${intervaloHoras} horas (${vezes}x ao dia)`;
}

export function ultimoDia(med: Medicamento): string | null {
  return med.duracaoDias ? somarDias(med.dataInicio, med.duracaoDias - 1) : null;
}

export function ativoNaData(med: Medicamento, data: string): boolean {
  if (!med.ativo) return false;
  if (diffDias(med.dataInicio, data) < 0) return false;
  const fim = ultimoDia(med);
  return !fim || diffDias(data, fim) >= 0;
}

export function chaveDose(medId: string, data: string, horario: string) {
  return `${medId}|${data}|${horario}`;
}

export function dosesDoDia(
  meds: ComId<Medicamento>[],
  data: string,
  ingestoes: ComId<Ingestao>[] = [],
): Dose[] {
  const mapa = new Map(ingestoes.map((i) => [chaveDose(i.medicamentoId, i.data, i.horarioPrevisto), i]));
  const doses: Dose[] = [];
  meds
    .filter((m) => ativoNaData(m, data))
    .forEach((med) =>
      horariosDoRemedio(med).forEach((horario) =>
        doses.push({
          med,
          data,
          horario,
          quando: deIso(data, horario),
          ingestao: mapa.get(chaveDose(med.id, data, horario)),
        }),
      ),
    );
  return doses.sort((a, b) => a.quando.getTime() - b.quando.getTime());
}

/**
 * Próxima dose que precisa de atenção: a mais antiga de hoje ainda não
 * registrada (atrasada) ou, se não houver, a próxima de amanhã.
 */
export function proximaDose(
  meds: ComId<Medicamento>[],
  ingestoes: ComId<Ingestao>[],
  hojeIso: string,
): Dose | null {
  const pendentesHoje = dosesDoDia(meds, hojeIso, ingestoes).filter((d) => !d.ingestao);
  if (pendentesHoje.length) return pendentesHoje[0];
  const amanha = dosesDoDia(meds, somarDias(hojeIso, 1));
  return amanha[0] ?? null;
}

/** Quantos dias o estoque ainda dura (null se o estoque não é controlado) */
export function diasDeEstoque(med: Medicamento): number | null {
  if (med.estoque === null || med.estoque === undefined) return null;
  const porDia = horariosDoRemedio(med).length * (med.quantidadePorDose || 1);
  return porDia > 0 ? Math.floor(med.estoque / porDia) : null;
}

export function descreverDose(med: Pick<Medicamento, "quantidadePorDose" | "forma" | "dosagem">): string {
  const q = med.quantidadePorDose || 1;
  const unidade: Record<string, [string, string]> = {
    comprimido: ["comprimido", "comprimidos"],
    "cápsula": ["cápsula", "cápsulas"],
    gotas: ["gota", "gotas"],
    xarope: ["ml", "ml"],
    "injeção": ["aplicação", "aplicações"],
    pomada: ["aplicação", "aplicações"],
    "inalação": ["jato", "jatos"],
    outro: ["dose", "doses"],
  };
  const [sing, plur] = unidade[med.forma] ?? ["dose", "doses"];
  const qtd = `${String(q).replace(".", ",")} ${q === 1 ? sing : plur}`;
  return med.dosagem ? `${qtd} de ${med.dosagem}` : qtd;
}
