// Modelos de dados do app. Cada coleção fica dentro de users/{uid}/ no Firestore,
// então cada usuário só enxerga os próprios dados (RF005, RF008).

export type ComId<T> = T & { id: string };

export interface Perfil {
  nome: string;
  email: string;
  metaAguaMl: number;
  pesoKg?: number | null;
  lembreteAgua?: boolean;
  criadoEm?: number;
}

export type FormaRemedio =
  | "comprimido"
  | "cápsula"
  | "gotas"
  | "xarope"
  | "injeção"
  | "pomada"
  | "inalação"
  | "outro";

export interface Medicamento {
  nome: string;
  dosagem: string; // ex.: "5mg"
  forma: FormaRemedio;
  quantidadePorDose: number; // ex.: 1 (comprimido)
  horarioInicial: string; // "HH:MM"
  intervaloHoras: number; // frequência: de X em X horas (24 = 1x ao dia)
  dataInicio: string; // "AAAA-MM-DD"
  duracaoDias: number | null; // null = uso contínuo
  observacoes?: string;
  cor?: string;
  estoque?: number | null; // unidades disponíveis (opcional)
  ativo: boolean;
  criadoEm: number;
}

export interface Ingestao {
  medicamentoId: string;
  nome: string;
  dosagem: string;
  data: string; // dia da dose "AAAA-MM-DD"
  horarioPrevisto: string; // "HH:MM"
  registradoEm: number; // timestamp de quando o usuário confirmou (RF009)
  status: "tomado" | "pulado";
}

export interface Receita {
  medico: string;
  crm?: string;
  especialidade?: string;
  telefone?: string;
  data: string; // "AAAA-MM-DD"
  validade?: string; // "AAAA-MM-DD"
  medicamentos: string;
  observacoes?: string;
  criadoEm: number;
}

export interface RegistroAgua {
  data: string; // "AAAA-MM-DD"
  ml: number;
  criadoEm: number;
}

export interface Exercicio {
  nome: string;
  duracao: string; // ex.: "15min" ou "10 reps"
  descricao?: string;
  criadoEm: number;
}

export interface ExercicioFeito {
  exercicioId: string;
  data: string;
  criadoEm: number;
}

export interface Consulta {
  titulo: string; // ex.: "Cardiologista"
  medico?: string;
  local?: string;
  data: string; // "AAAA-MM-DD"
  hora: string; // "HH:MM"
  observacoes?: string;
  criadoEm: number;
}

export interface ContatoEmergencia {
  nome: string;
  telefone: string;
  parentesco?: string;
  criadoEm: number;
}

export interface AlertaSos {
  criadoEm: number;
  latitude?: number | null;
  longitude?: number | null;
  contatosNotificados: number;
}

export type NomeColecao =
  | "medicamentos"
  | "ingestoes"
  | "receitas"
  | "agua"
  | "exercicios"
  | "exerciciosFeitos"
  | "consultas"
  | "contatos"
  | "alertasSos";
