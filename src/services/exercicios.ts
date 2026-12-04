import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { aposLogin, authPronta, db } from "../config/firebase";

export interface Exercicio {
  id: string;
  nome: string;
  /** Ex.: "15min" ou "10 reps" */
  duracaoReps: string;
  descricao: string;
  /** Dia (AAAA-MM-DD) em que foi marcado como feito. O check volta a ficar vazio no dia seguinte. */
  concluidoEm: string | null;
}

export type NovoExercicio = Pick<Exercicio, "nome" | "duracaoReps" | "descricao">;

const COLECAO = "exercicios";

export function hoje(data = new Date()): string {
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${data.getFullYear()}-${mes}-${dia}`;
}

export function ouvirExercicios(aoMudar: (lista: Exercicio[]) => void, aoFalhar?: (erro: Error) => void) {
  return aposLogin(() => {
    const q = query(collection(db, COLECAO), orderBy("createdAt", "asc"));
    return onSnapshot(
      q,
      (snap) =>
        aoMudar(
          snap.docs.map((d) => {
            const dados = d.data();
            return {
              id: d.id,
              nome: String(dados.nome ?? ""),
              duracaoReps: String(dados.duracaoReps ?? ""),
              descricao: String(dados.descricao ?? ""),
              concluidoEm: typeof dados.concluidoEm === "string" ? dados.concluidoEm : null,
            };
          }),
        ),
      (erro) => {
        console.error("Erro ao buscar exercícios:", erro);
        aoFalhar?.(erro);
      },
    );
  }, aoFalhar);
}

export async function adicionarExercicio(dados: NovoExercicio): Promise<void> {
  await authPronta;
  await addDoc(collection(db, COLECAO), { ...dados, concluidoEm: null, createdAt: serverTimestamp() });
}

export async function marcarExercicio(ex: Exercicio, feito: boolean): Promise<void> {
  await authPronta;
  await updateDoc(doc(db, COLECAO, ex.id), { concluidoEm: feito ? hoje() : null });
}

export async function removerExercicio(id: string): Promise<void> {
  await authPronta;
  await deleteDoc(doc(db, COLECAO, id));
}
