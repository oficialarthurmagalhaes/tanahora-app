// Camada de dados do app. As telas não falam com o Firebase diretamente:
// usam esta interface. Assim o app funciona com o Firebase (produção) ou,
// se ele não estiver configurado, com o armazenamento local do aparelho
// (modo demonstração, útil para apresentar e testar sem internet).
import { firebaseConfigurado } from "../config/firebase";
import type { NomeColecao, Perfil } from "../types";

export interface Usuario {
  uid: string;
  email: string;
}

export type Filtro = { campo: string; op: "==" | ">=" | "<="; valor: string | number };

export interface Backend {
  modo: "firebase" | "local";
  observarAutenticacao(cb: (u: Usuario | null) => void): () => void;
  cadastrar(nome: string, email: string, senha: string): Promise<void>;
  entrar(email: string, senha: string): Promise<void>;
  sair(): Promise<void>;
  recuperarSenha(email: string): Promise<void>;

  observarPerfil(uid: string, cb: (p: Perfil | null) => void): () => void;
  atualizarPerfil(uid: string, dados: Partial<Perfil>): Promise<void>;

  observar<T>(
    uid: string,
    colecao: NomeColecao,
    filtros: Filtro[],
    cb: (itens: (T & { id: string })[]) => void,
    erro?: (e: unknown) => void,
  ): () => void;
  adicionar<T extends object>(uid: string, colecao: NomeColecao, dados: T): Promise<string>;
  atualizar<T extends object>(uid: string, colecao: NomeColecao, id: string, dados: Partial<T>): Promise<void>;
  remover(uid: string, colecao: NomeColecao, id: string): Promise<void>;
}

export const perfilPadrao = (nome: string, email: string): Perfil => ({
  nome,
  email,
  metaAguaMl: 2000,
  pesoKg: null,
  lembreteAgua: false,
  criadoEm: Date.now(),
});

// Remove campos undefined (o Firestore não aceita undefined)
export function limpar<T extends object>(dados: T): T {
  const r: Record<string, unknown> = {};
  Object.entries(dados).forEach(([k, v]) => {
    if (v !== undefined) r[k] = v;
  });
  return r as T;
}

let instancia: Backend | null = null;

export function backend(): Backend {
  if (!instancia) {
    // Carregamento sob demanda: só importa o Firebase se ele for usado
    /* eslint-disable @typescript-eslint/no-require-imports */
    instancia = firebaseConfigurado
      ? require("./firebaseBackend").criarBackendFirebase()
      : require("./localBackend").criarBackendLocal();
    /* eslint-enable @typescript-eslint/no-require-imports */
  }
  return instancia!;
}

// Traduz mensagens de erro do Firebase Auth para português
export function mensagemErro(e: unknown): string {
  const codigo = (e as { code?: string })?.code ?? "";
  const mapa: Record<string, string> = {
    "auth/invalid-email": "E-mail inválido.",
    "auth/missing-password": "Digite a senha.",
    "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
    "auth/email-already-in-use": "Já existe uma conta com este e-mail.",
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/wrong-password": "E-mail ou senha incorretos.",
    "auth/user-not-found": "Não encontramos uma conta com este e-mail.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
    "auth/network-request-failed": "Sem conexão com a internet.",
  };
  if (mapa[codigo]) return mapa[codigo];
  if (e instanceof Error && e.message && !codigo) return e.message;
  return "Algo deu errado. Tente novamente.";
}
