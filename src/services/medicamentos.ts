import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { aposLogin, authPronta, db } from "../config/firebase";
import type { Medicamento, NovoMedicamento } from "../types/medicamento";
import { formatarIntervalo, parseIntervaloHoras } from "../utils/doses";

const COLECAO = "medicamentos";

/** Converte um documento do Firestore, aceitando também os cadastros antigos (intervalo só em texto). */
function paraMedicamento(id: string, dados: Record<string, unknown>): Medicamento {
  const intervaloHoras = parseIntervaloHoras(dados.intervaloHoras ?? dados.intervalo) ?? 24;
  return {
    id,
    nome: String(dados.nome ?? ""),
    dosagem: String(dados.dosagem ?? ""),
    horario: String(dados.horario ?? ""),
    intervaloHoras,
    duracao: String(dados.duracao ?? "Uso contínuo"),
    intervalo:
      typeof dados.intervalo === "string" && dados.intervalo ? dados.intervalo : formatarIntervalo(intervaloHoras),
  };
}

/** Escuta a lista de medicamentos em tempo real. Retorna a função para parar de escutar. */
export function ouvirMedicamentos(
  aoMudar: (lista: Medicamento[]) => void,
  aoFalhar?: (erro: Error) => void,
): () => void {
  return aposLogin(() => {
    const q = query(collection(db, COLECAO), orderBy("createdAt", "desc"));
    return onSnapshot(
      q,
      (snapshot) => aoMudar(snapshot.docs.map((d) => paraMedicamento(d.id, d.data()))),
      (erro) => {
        console.error("Erro ao buscar medicamentos:", erro);
        aoFalhar?.(erro);
      },
    );
  }, aoFalhar);
}

export async function adicionarMedicamento(dados: NovoMedicamento): Promise<Medicamento> {
  await authPronta;
  const ref = await addDoc(collection(db, COLECAO), { ...dados, createdAt: serverTimestamp() });
  return { id: ref.id, ...dados };
}

export async function removerMedicamento(id: string): Promise<void> {
  await authPronta;
  await deleteDoc(doc(db, COLECAO, id));
}

/** Guarda que o usuário confirmou ter tomado a dose. */
export async function registrarDoseTomada(med: Medicamento, horarioPrevisto: Date): Promise<void> {
  await authPronta;
  await addDoc(collection(db, "doses_tomadas"), {
    medicamentoId: med.id,
    nome: med.nome,
    dosagem: med.dosagem,
    horarioPrevisto,
    tomadaEm: serverTimestamp(),
  });
}
