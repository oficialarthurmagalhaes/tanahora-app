// Hook que escuta uma coleção do usuário em tempo real.
import { useEffect, useState } from "react";
import { useUid } from "../context/AuthContext";
import { backend, type Filtro } from "../services/backend";
import type { ComId, NomeColecao } from "../types";

export function useColecao<T>(colecao: NomeColecao, filtros: Filtro[] = []) {
  const uid = useUid();
  const [itens, setItens] = useState<ComId<T>[]>([]);
  const [carregando, setCarregando] = useState(true);
  const chaveFiltros = JSON.stringify(filtros);

  useEffect(() => {
    if (!uid) return;
    setCarregando(true);
    return backend().observar<T>(
      uid,
      colecao,
      JSON.parse(chaveFiltros),
      (lista) => {
        setItens(lista);
        setCarregando(false);
      },
      () => setCarregando(false),
    );
  }, [uid, colecao, chaveFiltros]);

  return { itens, carregando };
}

/** Atalhos para gravar dados do usuário logado */
export function useAcoes() {
  const uid = useUid();
  const b = backend();
  return {
    adicionar: <T extends object>(c: NomeColecao, d: T) => b.adicionar(uid, c, d),
    atualizar: <T extends object>(c: NomeColecao, id: string, d: Partial<T>) => b.atualizar(uid, c, id, d),
    remover: (c: NomeColecao, id: string) => b.remover(uid, c, id),
    atualizarPerfil: b.atualizarPerfil.bind(b, uid),
  };
}
