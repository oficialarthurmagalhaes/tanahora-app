// RF004 – Solicitar socorro
// Ao confirmar, o app pega a localização e prepara uma mensagem de socorro
// para todos os contatos de emergência cadastrados. Há também atalhos para
// ligar para o SAMU (192), Bombeiros (193) e Polícia (190).
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import * as SMS from "expo-sms";
import React, { useEffect, useState } from "react";
import { Linking, Platform, Pressable, StyleSheet, Vibration, View } from "react-native";
import { T } from "@/src/components/T";
import { Aviso, Botao, Cabecalho, Tela, estilos as ui } from "@/src/components/ui";
import { useAuth } from "@/src/context/AuthContext";
import { useAcoes, useColecao } from "@/src/hooks/useColecao";
import { cores } from "@/src/theme";
import type { AlertaSos, ContatoEmergencia } from "@/src/types";
import { primeiroNome } from "@/src/utils/datas";
import { telefoneLimpo, telefoneWhatsApp } from "@/src/utils/telefone";

const SEGUNDOS = 5;

async function obterLocalizacao(): Promise<Location.LocationObject | null> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return null;
    const atual = Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const limite = new Promise<null>((r) => setTimeout(() => r(null), 8000));
    return (await Promise.race([atual, limite])) ?? (await Location.getLastKnownPositionAsync());
  } catch {
    return null;
  }
}

export default function Sos() {
  const router = useRouter();
  const { perfil } = useAuth();
  const acoes = useAcoes();
  const { itens } = useColecao<ContatoEmergencia>("contatos");
  const contatos = [...itens].sort((a, b) => a.criadoEm - b.criadoEm);
  const principal = contatos[0];
  const [contagem, setContagem] = useState<number | null>(null);
  const [estado, setEstado] = useState<"" | "enviando" | "enviado">("");
  const [mensagem, setMensagem] = useState("");
  // Contagem regressiva de 5 segundos (dá tempo de cancelar um toque acidental)
  useEffect(() => {
    if (contagem === null) return;
    if (contagem === 0) {
      setContagem(null);
      disparar();
      return;
    }
    const t = setTimeout(() => setContagem(contagem - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contagem]);

  const iniciar = () => {
    if (Platform.OS !== "web") Vibration.vibrate(300);
    setContagem(SEGUNDOS);
  };

  const cancelar = () => setContagem(null);

  const disparar = async () => {
    setEstado("enviando");
    const loc = await obterLocalizacao();
    const nome = perfil?.nome || "Usuário do Tá na Hora!";
    const link = loc ? `https://maps.google.com/?q=${loc.coords.latitude},${loc.coords.longitude}` : "";
    const texto = `🆘 SOCORRO! ${nome} acionou o botão de emergência do app Tá na Hora! e precisa de ajuda.${link ? ` Localização: ${link}` : ""}`;
    setMensagem(texto);

    await acoes
      .adicionar<AlertaSos>("alertasSos", {
        criadoEm: Date.now(),
        latitude: loc?.coords.latitude ?? null,
        longitude: loc?.coords.longitude ?? null,
        contatosNotificados: contatos.length,
      })
      .catch(() => {});

    if (contatos.length && Platform.OS !== "web" && (await SMS.isAvailableAsync())) {
      try {
        await SMS.sendSMSAsync(contatos.map((c) => telefoneLimpo(c.telefone)), texto);
      } catch {}
    }
    setEstado("enviado");
  };

  const ligar = (numero: string) => Linking.openURL(`tel:${telefoneLimpo(numero)}`);
  const whatsapp = (c: ContatoEmergencia) =>
    Linking.openURL(`https://wa.me/${telefoneWhatsApp(c.telefone)}?text=${encodeURIComponent(mensagem)}`);

  return (
    <Tela fundo="#FFF5F5">
      <Cabecalho titulo="EMERGÊNCIA" />
      <View style={[ui.conteudo, { alignItems: "center" }]}>
        {estado === "enviado" ? (
          <View style={{ width: "100%", gap: 12 }}>
            <Aviso
              tipo="sucesso"
              texto={
                contatos.length
                  ? `Mensagem de socorro preparada para ${contatos.length} contato(s). Se o aplicativo de mensagens abriu, toque em ENVIAR.`
                  : "Alerta registrado. Cadastre contatos de emergência para que eles sejam avisados."
              }
            />
            {principal && (
              <>
                <Botao titulo={`LIGAR PARA ${primeiroNome(principal.nome).toUpperCase()}`} variante="sucesso" icone="phone" onPress={() => ligar(principal.telefone)} />
                <Botao titulo={`AVISAR ${primeiroNome(principal.nome).toUpperCase()} NO WHATSAPP`} variante="sucesso" icone="whatsapp" onPress={() => whatsapp(principal)} />
              </>
            )}
            <Botao titulo="ESTOU BEM, VOLTAR" variante="contorno" icone="home" onPress={() => router.replace("/")} />
          </View>
        ) : contagem !== null ? (
          <View style={{ alignItems: "center", gap: 16, width: "100%" }}>
            <T size={24} weight="800" align="center">Enviando pedido de socorro em</T>
            <View style={estilos.contagem} accessibilityLiveRegion="assertive">
              <T size={90} weight="900" color="#FFFFFF">{contagem}</T>
            </View>
            <Botao titulo="CANCELAR" variante="contorno" icone="close" onPress={cancelar} estilo={{ alignSelf: "stretch", minHeight: 70 }} />
          </View>
        ) : (
          <>
            <T size={20} align="center" style={{ marginBottom: 20 }}>
              Precisa de ajuda? Aperte o botão. Seus contatos receberão uma mensagem com sua localização.
            </T>
            <Pressable
              onPress={iniciar}
              disabled={estado === "enviando"}
              style={({ pressed }) => [estilos.botaoSos, pressed && { transform: [{ scale: 0.97 }] }]}
              accessibilityRole="button"
              accessibilityLabel="Pedir socorro. Começa uma contagem de 5 segundos que pode ser cancelada."
            >
              <MaterialCommunityIcons name="alarm-light" size={70} color="white" />
              <T size={44} weight="900" color="#FFFFFF">SOS</T>
              <T size={18} weight="800" color="#FFFFFF">{estado === "enviando" ? "ENVIANDO..." : "PEDIR SOCORRO"}</T>
            </Pressable>
            {contatos.length === 0 && (
              <View style={{ width: "100%", marginTop: 20 }}>
                <Aviso tipo="alerta" texto="Você ainda não cadastrou contatos de emergência." />
                <Botao titulo="CADASTRAR CONTATOS" icone="account-plus" onPress={() => router.push("/contatos")} />
              </View>
            )}
          </>
        )}

        <T size={18} weight="900" style={{ marginTop: 30, marginBottom: 10, alignSelf: "flex-start" }}>
          LIGAR DIRETO PARA:
        </T>
        <View style={estilos.grade}>
          <Discagem numero="192" nome="SAMU" icone="ambulance" onPress={() => ligar("192")} />
          <Discagem numero="193" nome="Bombeiros" icone="fire-truck" onPress={() => ligar("193")} />
          <Discagem numero="190" nome="Polícia" icone="police-badge" onPress={() => ligar("190")} />
        </View>
      </View>
    </Tela>
  );
}

function Discagem(p: { numero: string; nome: string; icone: keyof typeof MaterialCommunityIcons.glyphMap; onPress: () => void }) {
  return (
    <Pressable onPress={p.onPress} style={estilos.discagem} accessibilityRole="button" accessibilityLabel={`Ligar para ${p.nome}, ${p.numero}`}>
      <MaterialCommunityIcons name={p.icone} size={36} color={cores.sos} />
      <T size={24} weight="900">{p.numero}</T>
      <T size={15} weight="700">{p.nome}</T>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botaoSos: {
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: cores.sos,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 10,
    borderColor: "#FFCDD2",
    elevation: 8,
    shadowColor: cores.sos,
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  contagem: { width: 180, height: 180, borderRadius: 90, backgroundColor: cores.sos, alignItems: "center", justifyContent: "center" },
  grade: { flexDirection: "row", gap: 10, width: "100%" },
  discagem: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#FFCDD2",
  },
});
