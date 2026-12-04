// Contatos de emergência (usados pelo SOS – RF004)
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Linking, Pressable, View } from "react-native";
import { T } from "@/src/components/T";
import { Aviso, Botao, BotaoAdicionar, Cabecalho, Carregando, Cartao, IconeRedondo, Tela, Vazio, estilos as ui } from "@/src/components/ui";
import { useColecao } from "@/src/hooks/useColecao";
import { cores } from "@/src/theme";
import type { ContatoEmergencia } from "@/src/types";
import { telefoneLimpo } from "@/src/utils/telefone";

export default function Contatos() {
  const router = useRouter();
  const { itens, carregando } = useColecao<ContatoEmergencia>("contatos");
  const contatos = [...itens].sort((a, b) => a.criadoEm - b.criadoEm);

  return (
    <Tela>
      <Cabecalho titulo="CONTATOS" direita={<BotaoAdicionar rotulo="Adicionar contato" onPress={() => router.push("/contatos/novo")} />} />
      <View style={ui.conteudo}>
        <Aviso texto="Estas pessoas recebem uma mensagem com sua localização quando você aperta o SOS. O primeiro da lista é o contato principal." />
        {carregando ? (
          <Carregando />
        ) : contatos.length === 0 ? (
          <Vazio
            icone="account-heart"
            texto="Nenhum contato de emergência. Adicione um familiar, vizinho ou cuidador."
            acao={<Botao titulo="ADICIONAR CONTATO" icone="plus" onPress={() => router.push("/contatos/novo")} />}
          />
        ) : (
          contatos.map((c, i) => (
            <Cartao key={c.id}>
              <View style={ui.linha}>
                <Pressable style={[ui.linha, { flex: 1 }]} onPress={() => router.push({ pathname: "/contatos/novo", params: { id: c.id } })} accessibilityRole="button" accessibilityLabel={`Editar ${c.nome}`}>
                  <IconeRedondo nome={i === 0 ? "star" : "account"} cor={cores.sos} fundo={cores.erroFundo} tamanho={56} />
                  <View style={{ flex: 1 }}>
                    <T size={19} weight="900">{c.nome}</T>
                    <T size={16} color={cores.textoSecundario}>{c.telefone}{c.parentesco ? ` • ${c.parentesco}` : ""}</T>
                    {i === 0 && <T size={14} weight="800" color={cores.sos}>CONTATO PRINCIPAL</T>}
                  </View>
                </Pressable>
                <Pressable
                  onPress={() => Linking.openURL(`tel:${telefoneLimpo(c.telefone)}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ligar para ${c.nome}`}
                  style={{ backgroundColor: cores.sucesso, width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" }}
                >
                  <MaterialCommunityIcons name="phone" size={28} color="white" />
                </Pressable>
              </View>
            </Cartao>
          ))
        )}
      </View>
    </Tela>
  );
}
