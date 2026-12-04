// Modo demonstração: guarda tudo no próprio aparelho (AsyncStorage).
// Usado automaticamente quando o Firebase não está configurado no .env.
// ATENÇÃO: não é seguro para dados reais (a senha fica só "embaralhada").
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { NomeColecao, Perfil } from "../types";
import { Backend, Filtro, Usuario, limpar, perfilPadrao } from "./backend";

type ContaLocal = { uid: string; email: string; senha: string };

const CHAVE_CONTAS = "tanahora:demo:contas";
const CHAVE_SESSAO = "tanahora:demo:sessao";
const chaveColecao = (uid: string, c: string) => `tanahora:demo:${uid}:${c}`;
const chavePerfil = (uid: string) => `tanahora:demo:${uid}:perfil`;

function embaralhar(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
  return (h >>> 0).toString(36);
}

const gerarId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function erro(code: string): Error {
  const e = new Error(code) as Error & { code: string };
  e.code = code;
  return e;
}

async function lerJson<T>(chave: string, padrao: T): Promise<T> {
  const v = await AsyncStorage.getItem(chave);
  return v ? (JSON.parse(v) as T) : padrao;
}

export function criarBackendLocal(): Backend {
  const ouvintesAuth = new Set<(u: Usuario | null) => void>();
  const ouvintesDados = new Map<string, Set<() => void>>();
  let usuarioAtual: Usuario | null = null;
  let carregado = false;

  const emitirAuth = () => ouvintesAuth.forEach((cb) => cb(usuarioAtual));
  const emitirDados = (chave: string) => ouvintesDados.get(chave)?.forEach((cb) => cb());
  const ouvir = (chave: string, cb: () => void) => {
    if (!ouvintesDados.has(chave)) ouvintesDados.set(chave, new Set());
    ouvintesDados.get(chave)!.add(cb);
    return () => ouvintesDados.get(chave)?.delete(cb);
  };

  const iniciar = (async () => {
    usuarioAtual = await lerJson<Usuario | null>(CHAVE_SESSAO, null);
    carregado = true;
    emitirAuth();
  })();

  async function salvarLista(uid: string, c: string, lista: any[]) {
    await AsyncStorage.setItem(chaveColecao(uid, c), JSON.stringify(lista));
    emitirDados(chaveColecao(uid, c));
  }

  const passa = (item: any, f: Filtro) => {
    const v = item[f.campo];
    if (f.op === "==") return v === f.valor;
    if (f.op === ">=") return v >= f.valor;
    return v <= f.valor;
  };

  return {
    modo: "local",

    observarAutenticacao(cb) {
      ouvintesAuth.add(cb);
      if (carregado) cb(usuarioAtual);
      else iniciar.then(() => undefined);
      return () => ouvintesAuth.delete(cb);
    },

    async cadastrar(nome, email, senha) {
      email = email.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) throw erro("auth/invalid-email");
      if (senha.length < 6) throw erro("auth/weak-password");
      const contas = await lerJson<ContaLocal[]>(CHAVE_CONTAS, []);
      if (contas.some((c) => c.email === email)) throw erro("auth/email-already-in-use");
      const conta = { uid: gerarId(), email, senha: embaralhar(senha) };
      await AsyncStorage.setItem(CHAVE_CONTAS, JSON.stringify([...contas, conta]));
      await AsyncStorage.setItem(chavePerfil(conta.uid), JSON.stringify(perfilPadrao(nome, email)));
      usuarioAtual = { uid: conta.uid, email };
      await AsyncStorage.setItem(CHAVE_SESSAO, JSON.stringify(usuarioAtual));
      emitirAuth();
    },

    async entrar(email, senha) {
      email = email.trim().toLowerCase();
      const contas = await lerJson<ContaLocal[]>(CHAVE_CONTAS, []);
      const conta = contas.find((c) => c.email === email && c.senha === embaralhar(senha));
      if (!conta) throw erro("auth/invalid-credential");
      usuarioAtual = { uid: conta.uid, email };
      await AsyncStorage.setItem(CHAVE_SESSAO, JSON.stringify(usuarioAtual));
      emitirAuth();
    },

    async sair() {
      usuarioAtual = null;
      await AsyncStorage.removeItem(CHAVE_SESSAO);
      emitirAuth();
    },

    async recuperarSenha() {
      throw new Error(
        "No modo demonstração não há envio de e-mail. Configure o Firebase para recuperar senhas.",
      );
    },

    observarPerfil(uid, cb) {
      const chave = chavePerfil(uid);
      const ler = () => lerJson<Perfil | null>(chave, null).then(cb);
      ler();
      return ouvir(chave, ler);
    },

    async atualizarPerfil(uid, dados) {
      const chave = chavePerfil(uid);
      const atual = await lerJson<Perfil | null>(chave, null);
      await AsyncStorage.setItem(chave, JSON.stringify({ ...(atual ?? {}), ...limpar(dados) }));
      emitirDados(chave);
    },

    observar(uid, colecao, filtros, cb) {
      const chave = chaveColecao(uid, colecao);
      const ler = () =>
        lerJson<any[]>(chave, []).then((lista) =>
          cb(lista.filter((item) => filtros.every((f) => passa(item, f)))),
        );
      ler();
      return ouvir(chave, ler);
    },

    async adicionar(uid, colecao: NomeColecao, dados) {
      const lista = await lerJson<any[]>(chaveColecao(uid, colecao), []);
      const id = gerarId();
      await salvarLista(uid, colecao, [...lista, { ...limpar(dados), id }]);
      return id;
    },

    async atualizar(uid, colecao, id, dados) {
      const lista = await lerJson<any[]>(chaveColecao(uid, colecao), []);
      await salvarLista(
        uid,
        colecao,
        lista.map((i) => (i.id === id ? { ...i, ...limpar(dados) } : i)),
      );
    },

    async remover(uid, colecao, id) {
      const lista = await lerJson<any[]>(chaveColecao(uid, colecao), []);
      await salvarLista(uid, colecao, lista.filter((i) => i.id !== id));
    },
  };
}
