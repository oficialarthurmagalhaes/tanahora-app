// Exercícios diários (protótipo 3.3.4 – Treino de hoje)
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, View } from "react-native";
import { BarraInferior } from "@/src/components/BarraInferior";
import { T } from "@/src/components/T";
import { Aviso, Botao, Cabecalho, Carregando, Cartao, Tela, Vazio, confirmar, estilos as ui } from "@/src/components/ui";
import { useAcoes, useColecao } from "@/src/hooks/useColecao";
import { cores } from "@/src/theme";
import type { Exercicio, ExercicioFeito } from "@/src/types";
import { hoje } from "@/src/utils/datas";

const ROTINA_SUGERIDA: Omit<Exercicio, "criadoEm">[] = [
  { nome: "Caminhada leve", duracao: "15min", descricao: "Inicie o dia com movimento." },
  { nome: "Alongamento do pescoço", duracao: "5min", descricao: "Alivie a tensão cervical." },
  { nome: "Sentar e levantar", duracao: "10 reps", descricao: "Fortaleça as pernas. Use uma cadeira firme." },
  { nome: "Alongamento de ombros", duracao: "5min", descricao: "Melhore a postura." },
];

export default function Exercicios() {
  const router = useRouter();
  const dia = hoje();
  const acoes = useAcoes();
  const { itens: exercicios, carregando } = useColecao<Exercicio>("exercicios");
  const { itens: feitos } = useColecao<ExercicioFeito>("exerciciosFeitos", [{ campo: "data", op: "==", valor: dia }]);
  const lista = [...exercicios].sort((a, b) => a.criadoEm - b.criadoEm);
  const concluidos = lista.filter((e) => feitos.some((f) => f.exercicioId === e.id)).length;

  // A marcação vale só para o dia de hoje: amanhã a lista começa desmarcada
  const alternar = async (e: Exercicio & { id: string }) => {
    const feito = feitos.find((f) => f.exercicioId === e.id);
    if (feito) await acoes.remover("exerciciosFeitos", feito.id);
    else await acoes.adicionar<ExercicioFeito>("exerciciosFeitos", { exercicioId: e.id, data: dia, criadoEm: Date.now() });
  };

  const adicionarSugestao = async () => {
    const agora = Date.now();
    for (const [i, e] of ROTINA_SUGERIDA.entries()) await acoes.adicionar<Exercicio>("exercicios", { ...e, criadoEm: agora + i });
  };

  const excluir = async (e: Exercicio & { id: string }) => {
    if (await confirmar("Remover exercício", `Remover "${e.nome}" da sua rotina?`, "Remover")) acoes.remover("exercicios", e.id);
  };

  return (
    <Tela rodape={<BarraInferior />}>
      <Cabecalho
        titulo="TREINO DE HOJE"
        direita={
          <Pressable
            onPress={() => router.push("/exercicios/novo")}
            accessibilityRole="button"
            accessibilityLabel="Adicionar exercício"
            style={{ backgroundColor: cores.sucesso, width: 58, height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center" }}
          >
            <MaterialCommunityIcons name="plus" size={36} color="white" />
          </Pressable>
        }
      />
      <View style={ui.conteudo}>
        <T size={22} align="center" weight="600" style={{ marginBottom: 6 }}>SUA ROTINA DIÁRIA</T>
        {lista.length > 0 && (
          <T size={16} align="center" color={cores.textoSecundario} style={{ marginBottom: 14 }}>
            {concluidos} de {lista.length} concluídos hoje
          </T>
        )}
        {lista.length > 0 && concluidos === lista.length && <Aviso tipo="sucesso" texto="Rotina completa! Seu corpo agradece. 💪" />}

        {carregando ? (
          <Carregando />
        ) : lista.length === 0 ? (
          <Vazio
            icone="run"
            texto="Você ainda não tem exercícios. Comece com a rotina sugerida, bem leve, ou crie a sua."
            acao={<Botao titulo="USAR ROTINA SUGERIDA" icone="lightning-bolt" variante="sucesso" onPress={adicionarSugestao} />}
          />
        ) : (
          lista.map((e) => {
            const feito = feitos.some((f) => f.exercicioId === e.id);
            return (
              <Cartao key={e.id}>
                <View style={ui.linha}>
                  <Pressable
                    onPress={() => alternar(e)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: feito }}
                    accessibilityLabel={`${e.nome}, ${e.duracao}`}
                    style={[ui.linha, { flex: 1 }]}
                  >
                    <View
                      style={{
                        width: 60,
                        height: 60,
                        borderRadius: 14,
                        backgroundColor: feito ? cores.sucesso : "#ECEFF1",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Ionicons name="checkmark" size={44} color={feito ? "white" : "#9E9E9E"} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <T size={18} weight="900" style={feito ? { textDecorationLine: "line-through" } : undefined}>
                        {e.nome} ({e.duracao})
                      </T>
                      {!!e.descricao && <T size={15} color={cores.textoSecundario}>{e.descricao}</T>}
                    </View>
                  </Pressable>
                  <Pressable onPress={() => excluir(e)} accessibilityRole="button" accessibilityLabel={`Remover ${e.nome}`} hitSlop={10} style={{ padding: 6 }}>
                    <MaterialCommunityIcons name="trash-can-outline" size={24} color={cores.textoSuave} />
                  </Pressable>
                </View>
              </Cartao>
            );
          })
        )}
        <T size={14} color={cores.textoSuave} align="center" style={{ marginTop: 8 }}>
          Faça os exercícios no seu ritmo. Se sentir dor, tontura ou falta de ar, pare e procure orientação médica.
        </T>
      </View>
    </Tela>
  );
}
