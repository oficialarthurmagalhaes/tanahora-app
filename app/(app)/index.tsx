// Tela principal (protótipo 3.3.1)
import { FontAwesome5, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { BarraInferior } from "@/src/components/BarraInferior";
import { T } from "@/src/components/T";
import { Cartao, IconeRedondo, Tela, estilos as ui, type NomeIcone } from "@/src/components/ui";
import { useAuth } from "@/src/context/AuthContext";
import { useColecao } from "@/src/hooks/useColecao";
import { cores, raio, sombra } from "@/src/theme";
import type { Ingestao, Medicamento, RegistroAgua } from "@/src/types";
import { dataPorExtenso, hoje, primeiroNome, saudacao } from "@/src/utils/datas";
import { descreverDose, dosesDoDia, proximaDose } from "@/src/utils/doses";

export default function Inicio() {
  const router = useRouter();
  const { perfil } = useAuth();
  const dia = hoje();
  const nome = primeiroNome(perfil?.nome) || "tudo bem";
  const { itens: meds } = useColecao<Medicamento>("medicamentos");
  const { itens: ingestoes } = useColecao<Ingestao>("ingestoes", [{ campo: "data", op: "==", valor: dia }]);
  const { itens: agua } = useColecao<RegistroAgua>("agua", [{ campo: "data", op: "==", valor: dia }]);

  const dosesHoje = dosesDoDia(meds, dia, ingestoes);
  const tomadas = dosesHoje.filter((d) => d.ingestao?.status === "tomado").length;
  const proxima = proximaDose(meds, ingestoes, dia);
  const totalAgua = agua.reduce((s, r) => s + r.ml, 0);
  const meta = perfil?.metaAguaMl || 2000;

  let statusProxima = "";
  if (proxima) {
    const min = Math.round((proxima.quando.getTime() - Date.now()) / 60000);
    if (proxima.data !== dia) statusProxima = `Amanhã às ${proxima.horario}`;
    else if (min < -5) statusProxima = `ATRASADO desde ${proxima.horario}`;
    else if (min <= 5) statusProxima = "É AGORA!";
    else if (min < 60) statusProxima = `Daqui a ${min} min (${proxima.horario})`;
    else statusProxima = `Hoje às ${proxima.horario}`;
  }
  const atrasado = statusProxima.startsWith("ATRASADO") || statusProxima === "É AGORA!";

  return (
    <Tela rodape={<BarraInferior />}>
      <View style={estilos.cabecalho}>
        <Pressable
          style={estilos.sos}
          onPress={() => router.push("/sos")}
          accessibilityRole="button"
          accessibilityLabel="S O S. Pedir socorro"
        >
          <T size={20} weight="900" color="#FFFFFF">SOS</T>
          <MaterialCommunityIcons name="plus-circle" size={22} color="white" />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <T size={26}>{saudacao()},</T>
          <T size={30} weight="900" numberOfLines={1}>{nome}!</T>
        </View>
        <Pressable
          style={estilos.avatar}
          onPress={() => router.push("/perfil")}
          accessibilityRole="button"
          accessibilityLabel="Meu perfil e configurações"
        >
          <FontAwesome5 name="user-circle" size={54} color="#BDBDBD" />
        </Pressable>
      </View>

      <View style={ui.conteudo}>
        <T size={20} align="center" color={cores.textoSecundario} style={{ marginBottom: 4 }}>
          Olá, {nome}! Tudo pronto para hoje?
        </T>
        <T size={15} align="center" color={cores.textoSuave} style={{ marginBottom: 16 }}>
          {dataPorExtenso(dia)}
        </T>

        {proxima && (
          <Cartao
            onPress={() =>
              router.push({ pathname: "/alarme", params: { med: proxima.med.id, h: proxima.horario, d: proxima.data } })
            }
            rotulo={`Próximo remédio: ${proxima.med.nome}, ${statusProxima}`}
            estilo={{ backgroundColor: atrasado ? "#FFE3EC" : "white", borderWidth: 2, borderColor: atrasado ? cores.marca : "transparent" }}
          >
            <T size={14} weight="900" color={atrasado ? cores.primario : cores.textoSuave}>
              PRÓXIMO REMÉDIO
            </T>
            <View style={[ui.linha, { marginTop: 2 }]}>
              <T size={44} weight="900" style={{ flex: 1 }}>{proxima.horario}</T>
              <MaterialCommunityIcons name="chevron-right" size={34} color={cores.texto} />
            </View>
            <T size={21} weight="800">{proxima.med.nome}</T>
            <T size={16} color={cores.textoSecundario}>{descreverDose(proxima.med)}</T>
            <T size={16} weight="800" color={atrasado ? cores.primario : cores.azul} style={{ marginTop: 6 }}>
              {statusProxima}
            </T>
          </Cartao>
        )}

        <View style={estilos.resumo}>
          <Resumo
            icone="pill"
            cor={cores.azul}
            titulo="Remédios hoje"
            valor={dosesHoje.length ? `${tomadas} de ${dosesHoje.length}` : "—"}
            onPress={() => router.push("/remedios")}
          />
          <Resumo
            icone="cup-water"
            cor={cores.aguaEscuro}
            titulo="Água hoje"
            valor={`${(totalAgua / 1000).toFixed(1).replace(".", ",")} de ${(meta / 1000).toFixed(1).replace(".", ",")} L`}
            onPress={() => router.push("/agua")}
          />
        </View>

        <ItemMenu titulo="MEUS REMÉDIOS" subtitulo="Horários e doses para tomar." icone="pill" cor={cores.azul} fundo={cores.azulFundo} href="/remedios" />
        <ItemMenu titulo="MINHAS RECEITAS" subtitulo="Suas prescrições e contatos médicos." icone="file-document-outline" cor={cores.verde} fundo={cores.verdeFundo} href="/receitas" />
        <ItemMenu titulo="CALENDÁRIO" subtitulo="Próximas consultas e lembretes." icone="calendar-month" cor={cores.amarelo} fundo={cores.amareloFundo} href="/calendario" />
        <ItemMenu titulo="FALAR COM ATENDENTE" subtitulo="Dúvidas e ajuda em tempo real." icone="headset" cor={cores.roxo} fundo={cores.roxoFundo} href="/atendimento" />
        <ItemMenu titulo="HISTÓRICO E RELATÓRIO" subtitulo="Veja se tomou tudo certo e gere um PDF." icone="chart-box-outline" cor={cores.primario} fundo="#FCE4EC" href="/historico" />
        <ItemMenu titulo="CONTATOS DE EMERGÊNCIA" subtitulo="Quem será avisado no SOS." icone="account-heart" cor={cores.sos} fundo={cores.erroFundo} href="/contatos" />
      </View>
    </Tela>
  );
}

function ItemMenu(p: { titulo: string; subtitulo: string; icone: NomeIcone; cor: string; fundo: string; href: Href }) {
  const router = useRouter();
  return (
    <Cartao onPress={() => router.push(p.href)} rotulo={`${p.titulo}. ${p.subtitulo}`}>
      <View style={ui.linha}>
        <IconeRedondo nome={p.icone} cor={p.cor} fundo={p.fundo} tamanho={68} />
        <View style={{ flex: 1 }}>
          <T size={19} weight="900">{p.titulo}</T>
          <T size={15} color={cores.textoSecundario}>{p.subtitulo}</T>
        </View>
      </View>
    </Cartao>
  );
}

function Resumo(p: { icone: NomeIcone; cor: string; titulo: string; valor: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={p.onPress}
      style={estilos.cartaoResumo}
      accessibilityRole="button"
      accessibilityLabel={`${p.titulo}: ${p.valor}`}
    >
      <MaterialCommunityIcons name={p.icone} size={28} color={p.cor} />
      <T size={14} color={cores.textoSecundario} weight="700">{p.titulo}</T>
      <T size={18} weight="900">{p.valor}</T>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: cores.cabecalho,
    borderBottomLeftRadius: raio.g,
    borderBottomRightRadius: raio.g,
  },
  sos: {
    backgroundColor: cores.sos,
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: "center",
    justifyContent: "center",
    ...sombra,
    elevation: 6,
  },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#eee",
  },
  resumo: { flexDirection: "row", gap: 12, marginBottom: 14 },
  cartaoResumo: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: raio.m,
    padding: 14,
    gap: 2,
    ...sombra,
  },
});
