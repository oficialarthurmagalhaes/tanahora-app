export interface Medicamento {
  id: string;
  nome: string;
  dosagem: string;
  /** Horário da primeira dose do dia, no formato "HH:MM". */
  horario: string;
  /** Intervalo entre as doses, em horas (24 = uma vez ao dia). */
  intervaloHoras: number;
  /** Texto do intervalo, ex.: "De 8 em 8 horas". */
  intervalo: string;
  /** Duração do tratamento, ex.: "7 dias" ou "Uso contínuo". */
  duracao: string;
}

export type NovoMedicamento = Omit<Medicamento, "id">;
