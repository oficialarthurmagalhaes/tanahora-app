// Componentes visuais reutilizados pelas telas. Todos têm áreas de toque
// grandes (mínimo 56px) e rótulos para leitores de tela (RNF001/RNF003).
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useConfiguracoes } from "../context/ConfiguracoesContext";
import { cores, raio, sombra } from "../theme";
import { T } from "./T";

export type NomeIcone = keyof typeof MaterialCommunityIcons.glyphMap;

/** Área segura + largura máxima (fica bonito também em tablet e na web) */
export function Tela({
  children,
  fundo = cores.fundo,
  rolar = true,
  rodape,
  barraEscura = true,
}: {
  children: React.ReactNode;
  fundo?: string;
  rolar?: boolean;
  rodape?: React.ReactNode;
  barraEscura?: boolean;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: fundo }} edges={["top", "left", "right"]}>
      <StatusBar style={barraEscura ? "dark" : "light"} />
      <View style={estilos.centro}>
        {rolar ? (
          <ScrollView
            contentContainerStyle={{ paddingBottom: rodape ? 110 : 40 }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>{children}</View>
        )}
      </View>
      {rodape}
    </SafeAreaView>
  );
}

export function Cabecalho({
  titulo,
  voltar = true,
  direita,
}: {
  titulo: string;
  voltar?: boolean;
  direita?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <View style={estilos.cabecalho}>
      {voltar ? (
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          hitSlop={10}
          style={estilos.botaoIcone}
        >
          <Ionicons name="arrow-back" size={32} color={cores.texto} />
        </Pressable>
      ) : (
        <View style={estilos.botaoIcone} />
      )}
      <T size={22} weight="800" align="center" style={{ flex: 1 }} accessibilityRole="header">
        {titulo}
      </T>
      <View style={[estilos.botaoIcone, { alignItems: "flex-end" }]}>{direita}</View>
    </View>
  );
}

/** Botão redondo de "+" usado no canto do cabeçalho */
export function BotaoAdicionar({ onPress, rotulo }: { onPress: () => void; rotulo: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      style={({ pressed }) => [estilos.botaoMais, pressed && { opacity: 0.7 }]}
    >
      <MaterialCommunityIcons name="plus" size={36} color="white" />
    </Pressable>
  );
}

type VarianteBotao = "primario" | "perigo" | "sucesso" | "secundario" | "contorno";

const coresBotao: Record<VarianteBotao, { fundo: string; texto: string; borda?: string }> = {
  primario: { fundo: cores.primario, texto: "#FFFFFF" },
  perigo: { fundo: cores.sos, texto: "#FFFFFF" },
  sucesso: { fundo: cores.sucesso, texto: "#FFFFFF" },
  secundario: { fundo: cores.cabecalho, texto: cores.texto },
  contorno: { fundo: "transparent", texto: cores.texto, borda: cores.texto },
};

export function Botao({
  titulo,
  onPress,
  variante = "primario",
  icone,
  carregando,
  desabilitado,
  estilo,
}: {
  titulo: string;
  onPress: () => void;
  variante?: VarianteBotao;
  icone?: NomeIcone;
  carregando?: boolean;
  desabilitado?: boolean;
  estilo?: ViewStyle;
}) {
  const c = coresBotao[variante];
  const inativo = desabilitado || carregando;
  return (
    <Pressable
      onPress={onPress}
      disabled={inativo}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: !!inativo, busy: !!carregando }}
      style={({ pressed }) => [
        estilos.botao,
        { backgroundColor: c.fundo, borderColor: c.borda ?? c.fundo },
        (pressed || inativo) && { opacity: 0.65 },
        estilo,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={c.texto} />
      ) : (
        <>
          {icone && <MaterialCommunityIcons name={icone} size={26} color={c.texto} />}
          <T size={18} weight="800" color={c.texto} align="center">
            {titulo}
          </T>
        </>
      )}
    </Pressable>
  );
}

export function Cartao({
  children,
  onPress,
  rotulo,
  estilo,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  rotulo?: string;
  estilo?: ViewStyle;
}) {
  const { altoContraste } = useConfiguracoes();
  const base = [estilos.cartao, altoContraste && { borderWidth: 2, borderColor: "#000" }, estilo];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      style={({ pressed }) => [...base, pressed && { opacity: 0.8, transform: [{ scale: 0.99 }] }]}
    >
      {children}
    </Pressable>
  );
}

export function IconeRedondo({
  nome,
  cor,
  fundo,
  tamanho = 64,
}: {
  nome: NomeIcone;
  cor: string;
  fundo: string;
  tamanho?: number;
}) {
  return (
    <View
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: tamanho / 4,
        backgroundColor: fundo,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <MaterialCommunityIcons name={nome} size={tamanho * 0.58} color={cor} />
    </View>
  );
}

export function Campo({
  rotulo,
  erro,
  dica,
  ...props
}: TextInputProps & { rotulo: string; erro?: string; dica?: string }) {
  const { escala } = useConfiguracoes();
  return (
    <View style={{ marginBottom: 16 }}>
      <T size={16} weight="800" style={{ marginBottom: 6 }}>
        {rotulo.toUpperCase()}
      </T>
      <TextInput
        accessibilityLabel={rotulo}
        placeholderTextColor="#8A8A8A"
        style={[
          estilos.campo,
          { fontSize: Math.round(18 * escala) },
          props.multiline && { minHeight: 100, textAlignVertical: "top" },
          !!erro && { borderColor: cores.erro, borderWidth: 2 },
        ]}
        {...props}
      />
      {!!dica && !erro && (
        <T size={14} color={cores.textoSuave} style={{ marginTop: 4 }}>
          {dica}
        </T>
      )}
      {!!erro && (
        <T size={14} color={cores.erro} weight="700" style={{ marginTop: 4 }}>
          {erro}
        </T>
      )}
    </View>
  );
}

/** Escolha de uma opção entre várias, com botões grandes */
export function Opcoes<V extends string | number>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
}: {
  rotulo?: string;
  opcoes: { valor: V; texto: string }[];
  valor: V;
  aoMudar: (v: V) => void;
}) {
  return (
    <View style={{ marginBottom: 16 }}>
      {!!rotulo && (
        <T size={16} weight="800" style={{ marginBottom: 6 }}>
          {rotulo.toUpperCase()}
        </T>
      )}
      <View style={estilos.opcoes} accessibilityRole="radiogroup">
        {opcoes.map((o) => {
          const sel = o.valor === valor;
          return (
            <Pressable
              key={String(o.valor)}
              onPress={() => aoMudar(o.valor)}
              accessibilityRole="radio"
              accessibilityState={{ checked: sel }}
              accessibilityLabel={o.texto}
              style={[estilos.opcao, sel && estilos.opcaoSel]}
            >
              <T size={16} weight={sel ? "800" : "600"} color={sel ? "#FFFFFF" : cores.texto}>
                {o.texto}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Seletor de horário com botões + e − (mais fácil que digitar) */
export function SeletorHora({
  rotulo,
  valor,
  aoMudar,
}: {
  rotulo: string;
  valor: string;
  aoMudar: (v: string) => void;
}) {
  const [h, m] = valor.split(":").map(Number);
  const mudar = (dh: number, dm: number) => {
    let total = h * 60 + m + dh * 60 + dm;
    total = ((total % 1440) + 1440) % 1440;
    aoMudar(`${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`);
  };
  const Passo = ({ icone, onPress, rot }: { icone: NomeIcone; onPress: () => void; rot: string }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={rot} style={estilos.passo}>
      <MaterialCommunityIcons name={icone} size={30} color={cores.texto} />
    </Pressable>
  );
  return (
    <View style={{ marginBottom: 16 }}>
      <T size={16} weight="800" style={{ marginBottom: 6 }}>
        {rotulo.toUpperCase()}
      </T>
      <View style={estilos.seletorHora} accessible accessibilityLabel={`${rotulo}: ${valor}`}>
        <View style={estilos.colunaHora}>
          <Passo icone="chevron-up" onPress={() => mudar(1, 0)} rot="Aumentar hora" />
          <T size={40} weight="800">{String(h).padStart(2, "0")}</T>
          <Passo icone="chevron-down" onPress={() => mudar(-1, 0)} rot="Diminuir hora" />
        </View>
        <T size={40} weight="800">:</T>
        <View style={estilos.colunaHora}>
          <Passo icone="chevron-up" onPress={() => mudar(0, 5)} rot="Aumentar 5 minutos" />
          <T size={40} weight="800">{String(m).padStart(2, "0")}</T>
          <Passo icone="chevron-down" onPress={() => mudar(0, -5)} rot="Diminuir 5 minutos" />
        </View>
      </View>
    </View>
  );
}

export function Vazio({ icone, texto, acao }: { icone: NomeIcone; texto: string; acao?: React.ReactNode }) {
  return (
    <View style={{ alignItems: "center", padding: 30, gap: 14 }}>
      <MaterialCommunityIcons name={icone} size={72} color="#BDBDBD" />
      <T size={18} color={cores.textoSecundario} align="center">
        {texto}
      </T>
      {acao}
    </View>
  );
}

export function Carregando() {
  return <ActivityIndicator size="large" color={cores.primario} style={{ marginTop: 50 }} />;
}

export function Aviso({ texto, tipo = "info" }: { texto: string; tipo?: "info" | "alerta" | "sucesso" }) {
  const c =
    tipo === "alerta"
      ? { fundo: cores.avisoFundo, texto: cores.aviso, icone: "alert-circle" as NomeIcone }
      : tipo === "sucesso"
        ? { fundo: cores.sucessoFundo, texto: cores.sucesso, icone: "check-circle" as NomeIcone }
        : { fundo: cores.azulFundo, texto: cores.azul, icone: "information" as NomeIcone };
  return (
    <View style={[estilos.aviso, { backgroundColor: c.fundo }]} accessibilityRole="alert">
      <MaterialCommunityIcons name={c.icone} size={26} color={c.texto} />
      <T size={16} color={c.texto} weight="600" style={{ flex: 1 }}>
        {texto}
      </T>
    </View>
  );
}

/** Mensagem simples que funciona no celular e na web */
export function avisar(titulo: string, mensagem = "") {
  if (Platform.OS === "web") window.alert(mensagem ? `${titulo}\n\n${mensagem}` : titulo);
  else Alert.alert(titulo, mensagem);
}

/** Pergunta de confirmação (Sim/Não) que funciona no celular e na web */
export function confirmar(titulo: string, mensagem: string, textoSim = "Sim"): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(window.confirm(`${titulo}\n\n${mensagem}`));
  return new Promise((resolve) =>
    Alert.alert(titulo, mensagem, [
      { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
      { text: textoSim, style: "destructive", onPress: () => resolve(true) },
    ]),
  );
}

export const estilos = StyleSheet.create({
  centro: { flex: 1, width: "100%", maxWidth: 720, alignSelf: "center" },
  conteudo: { paddingHorizontal: 20, paddingTop: 16 },
  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: cores.cabecalho,
    borderBottomLeftRadius: raio.g,
    borderBottomRightRadius: raio.g,
    gap: 8,
  },
  botaoIcone: { minWidth: 60, minHeight: 56, justifyContent: "center" },
  botaoMais: {
    backgroundColor: cores.sos,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    ...sombra,
  },
  botao: {
    minHeight: 60,
    borderRadius: raio.m,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 2,
  },
  cartao: {
    backgroundColor: cores.cartao,
    borderRadius: raio.g,
    padding: 16,
    marginBottom: 14,
    ...sombra,
  },
  campo: {
    backgroundColor: "white",
    borderRadius: raio.m,
    borderWidth: 1.5,
    borderColor: cores.borda,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: cores.texto,
    minHeight: 58,
  },
  opcoes: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  opcao: {
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: cores.texto,
    justifyContent: "center",
    backgroundColor: "white",
  },
  opcaoSel: { backgroundColor: cores.primario, borderColor: cores.primario },
  seletorHora: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "white",
    borderRadius: raio.m,
    borderWidth: 1.5,
    borderColor: cores.borda,
    paddingVertical: 6,
    gap: 18,
  },
  colunaHora: { alignItems: "center" },
  passo: { width: 64, height: 48, alignItems: "center", justifyContent: "center" },
  aviso: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: raio.m,
    marginBottom: 14,
  },
  linha: { flexDirection: "row", alignItems: "center", gap: 14 },
});
