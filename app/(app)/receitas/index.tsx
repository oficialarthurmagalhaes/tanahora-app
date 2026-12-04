// RF008 – Listar receitas
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Linking, Pressable, View } from "react-native";
import { T } from "@/src/components/T";
import { Botao, BotaoAdicionar, Cabecalho, Carregando, Cartao, IconeRedondo, Tela, Vazio, estilos as ui } from "@/src/components/ui";
import { useColecao } from "@/src/hooks/useColecao";
import { cores } from "@/src/theme";
import type { Receita } from "@/src/types";
import { diffDias, formatarData, hoje } from "@/src/utils/datas";

export default function ListaReceitas() {
  const router = useRouter();
  const { itens, carregando } = useColecao<Receita>("receitas");
  const receitas = [...itens].sort((a, b) => b.data.localeCompare(a.data));
  const dia = hoje();

  return (
    <Tela>
      <Cabecalho
        titulo="MINHAS RECEITAS"
        direita={<BotaoAdicionar rotulo="Adicionar receita" onPress={() => router.push("/receitas/nova")} />}
      />
      <View style={ui.conteudo}>
        {carregando ? (
          <Carregando />
        ) : receitas.length === 0 ? (
          <Vazio
            icone="file-document-outline"
            texto="Nenhuma receita cadastrada. Guarde aqui as prescrições para mostrar a outros médicos quando precisar."
            acao={<Botao titulo="ADICIONAR RECEITA" icone="plus" onPress={() => router.push("/receitas/nova")} />}
          />
        ) : (
          receitas.map((r) => {
            const vencida = r.validade && diffDias(dia, r.validade) < 0;
            return (
              <Cartao key={r.id} onPress={() => router.push({ pathname: "/receitas/nova", params: { id: r.id } })} rotulo={`Receita do Dr. ${r.medico}`}>
                <View style={[ui.linha, { alignItems: "flex-start" }]}>
                  <IconeRedondo nome="file-document-outline" cor={cores.verde} fundo={cores.verdeFundo} />
                  <View style={{ flex: 1 }}>
                    <T size={19} weight="900">Dr(a). {r.medico}</T>
                    {!!r.especialidade && <T size={16} color={cores.textoSecundario}>{r.especialidade}{r.crm ? ` • CRM ${r.crm}` : ""}</T>}
                    <T size={15} color={cores.textoSecundario} style={{ marginTop: 4 }}>
                      📅 {formatarData(r.data)}
                      {r.validade ? `  •  Válida até ${formatarData(r.validade)}` : ""}
                    </T>
                    {vencida && <T size={15} weight="900" color={cores.sos}>RECEITA VENCIDA</T>}
                    <T size={16} style={{ marginTop: 6 }}>💊 {r.medicamentos}</T>
                    {!!r.observacoes && <T size={15} color={cores.textoSecundario}>{r.observacoes}</T>}
                  </View>
                </View>
                {!!r.telefone && (
                  <Pressable
                    onPress={() => Linking.openURL(`tel:${r.telefone!.replace(/[^\d+]/g, "")}`)}
                    accessibilityRole="button"
                    accessibilityLabel={`Ligar para o consultório, ${r.telefone}`}
                    style={[ui.linha, { marginTop: 12, backgroundColor: cores.verdeFundo, padding: 12, borderRadius: 12, justifyContent: "center" }]}
                  >
                    <MaterialCommunityIcons name="phone" size={24} color={cores.verde} />
                    <T size={17} weight="800" color={cores.verde}>Ligar para o consultório</T>
                  </Pressable>
                )}
              </Cartao>
            );
          })
        )}
      </View>
    </Tela>
  );
}
