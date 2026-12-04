// RF010 – Registrar consumo de água (protótipo 3.3.3 – Meta diária)
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { BarraInferior } from "@/src/components/BarraInferior";
import { T } from "@/src/components/T";
import { Aviso, Botao, Cabecalho, Campo, Cartao, Opcoes, Tela, avisar, estilos as ui } from "@/src/components/ui";
import { useAuth } from "@/src/context/AuthContext";
import { useAcoes, useColecao } from "@/src/hooks/useColecao";
import { cores, raio, sombra } from "@/src/theme";
import type { RegistroAgua } from "@/src/types";
import { hoje, horaAtual, somarDias } from "@/src/utils/datas";

const litros = (ml: number) => `${(ml / 1000).toFixed(ml % 1000 === 0 ? 0 : 1).replace(".", ",")}`;

export default function Agua() {
  const { perfil } = useAuth();
  const dia = hoje();
  const acoes = useAcoes();
  const meta = perfil?.metaAguaMl || 2000;
  const { itens: registros } = useColecao<RegistroAgua>("agua", [{ campo: "data", op: ">=", valor: somarDias(dia, -6) }]);
  const [modal, setModal] = useState<"" | "outro" | "meta">("");
  const [valorOutro, setValorOutro] = useState("");

  const deHoje = registros.filter((r) => r.data === dia).sort((a, b) => b.criadoEm - a.criadoEm);
  const total = deHoje.reduce((s, r) => s + r.ml, 0);
  const pct = Math.min(1, total / meta);

  const adicionar = (ml: number) => acoes.adicionar<RegistroAgua>("agua", { data: dia, ml, criadoEm: Date.now() });

  const adicionarOutro = () => {
    const ml = parseInt(valorOutro, 10);
    if (!ml || ml < 10 || ml > 3000) return avisar("Valor inválido", "Digite um valor entre 10 e 3000 ml.");
    adicionar(ml);
    setValorOutro("");
    setModal("");
  };

  // Últimos 7 dias para o mini-gráfico
  const semana = Array.from({ length: 7 }, (_, i) => {
    const d = somarDias(dia, i - 6);
    return { d, ml: registros.filter((r) => r.data === d).reduce((s, r) => s + r.ml, 0) };
  });
  const sugestaoPeso = perfil?.pesoKg ? Math.round((perfil.pesoKg * 35) / 100) * 100 : null;

  return (
    <Tela rodape={<BarraInferior />}>
      <Cabecalho titulo="ÁGUA" />
      <View style={[ui.conteudo, { alignItems: "center" }]}>
        <T size={38} weight="900" align="center">META DIÁRIA</T>
        <Pressable onPress={() => setModal("meta")} accessibilityRole="button" accessibilityLabel={`Meta de ${litros(meta)} litros. Toque para alterar`}>
          <T size={36} weight="900" align="center">
            {litros(meta)} LITROS <MaterialCommunityIcons name="pencil" size={24} />
          </T>
        </Pressable>

        <View style={estilos.linhaBotoes}>
          <BotaoCopo ml={350} legenda="(caneca de café)" icone="coffee" onPress={() => adicionar(350)} />
          <View style={{ alignItems: "center" }}>
            <View style={estilos.garrafa} accessible accessibilityLabel={`Você bebeu ${total} ml de ${meta}`}>
              <View style={[estilos.agua, { height: `${pct * 100}%` }]} />
              <View style={estilos.textoGarrafa}>
                <T size={22} weight="900">{Math.round(pct * 100)}%</T>
                <T size={14} weight="700">{total} ml</T>
              </View>
            </View>
            <Pressable onPress={() => setModal("outro")} style={estilos.outro} accessibilityRole="button" accessibilityLabel="Outro valor">
              <MaterialCommunityIcons name="plus" size={34} color="white" />
              <T size={14} weight="900" color="#FFFFFF">OUTRO VALOR</T>
            </Pressable>
          </View>
          <BotaoCopo ml={200} legenda="(copo d'água)" icone="cup-water" onPress={() => adicionar(200)} />
        </View>

        {total >= meta && <Aviso tipo="sucesso" texto="Parabéns! Você bateu a meta de hoje! 🎉" />}
        {total < meta && (
          <T size={18} align="center" style={{ marginBottom: 14 }}>
            Faltam <T size={18} weight="900">{meta - total} ml</T> para a meta.
          </T>
        )}

        <Cartao estilo={{ width: "100%" }}>
          <T size={18} weight="900" style={{ marginBottom: 10 }}>ÚLTIMOS 7 DIAS</T>
          <View style={estilos.grafico}>
            {semana.map((s) => (
              <View key={s.d} style={{ flex: 1, alignItems: "center" }}>
                <View style={estilos.colunaFundo}>
                  <View
                    style={{
                      height: `${Math.min(100, (s.ml / meta) * 100)}%`,
                      backgroundColor: s.ml >= meta ? cores.sucesso : cores.agua,
                      borderRadius: 6,
                    }}
                  />
                </View>
                <T size={13} weight="700">{s.d.slice(8)}/{s.d.slice(5, 7)}</T>
              </View>
            ))}
          </View>
        </Cartao>

        <Cartao estilo={{ width: "100%" }}>
          <T size={18} weight="900" style={{ marginBottom: 6 }}>REGISTROS DE HOJE</T>
          {deHoje.length === 0 && <T size={16} color={cores.textoSuave}>Nada registrado ainda.</T>}
          {deHoje.map((r) => (
            <View key={r.id} style={[ui.linha, { paddingVertical: 6 }]}>
              <MaterialCommunityIcons name="water" size={24} color={cores.aguaEscuro} />
              <T size={17} style={{ flex: 1 }}>
                {r.ml} ml às {horaAtual(new Date(r.criadoEm))}
              </T>
              <Pressable
                onPress={() => acoes.remover("agua", r.id)}
                accessibilityRole="button"
                accessibilityLabel={`Apagar registro de ${r.ml} ml`}
                hitSlop={10}
                style={{ padding: 8 }}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={26} color={cores.sos} />
              </Pressable>
            </View>
          ))}
        </Cartao>
      </View>

      <Modal visible={!!modal} transparent animationType="fade" onRequestClose={() => setModal("")}>
        <View style={estilos.fundoModal}>
          <View style={estilos.modal}>
            {modal === "outro" ? (
              <>
                <Campo rotulo="Quantos ml?" keyboardType="number-pad" value={valorOutro} onChangeText={(t) => setValorOutro(t.replace(/\D/g, ""))} placeholder="Ex.: 500" autoFocus />
                <Botao titulo="ADICIONAR" icone="plus" onPress={adicionarOutro} />
              </>
            ) : (
              <>
                <Opcoes
                  rotulo="Nova meta diária"
                  valor={meta}
                  aoMudar={(v) => {
                    acoes.atualizarPerfil({ metaAguaMl: v });
                    setModal("");
                  }}
                  opcoes={[1500, 2000, 2500, 3000].map((v) => ({ valor: v, texto: `${litros(v)} L` }))}
                />
                {sugestaoPeso && (
                  <Botao
                    titulo={`Usar sugestão pelo peso: ${litros(sugestaoPeso)} L`}
                    variante="secundario"
                    onPress={() => {
                      acoes.atualizarPerfil({ metaAguaMl: sugestaoPeso });
                      setModal("");
                    }}
                  />
                )}
                <T size={14} color={cores.textoSuave} style={{ marginTop: 10 }}>
                  Pessoas com problemas no coração ou nos rins devem seguir a quantidade indicada pelo médico.
                </T>
              </>
            )}
            <Botao titulo="Cancelar" variante="contorno" onPress={() => setModal("")} estilo={{ marginTop: 12 }} />
          </View>
        </View>
      </Modal>
    </Tela>
  );
}

function BotaoCopo(p: { ml: number; legenda: string; icone: "coffee" | "cup-water"; onPress: () => void }) {
  return (
    <Pressable onPress={p.onPress} style={{ alignItems: "center", flex: 1 }} accessibilityRole="button" accessibilityLabel={`Adicionar ${p.ml} ml ${p.legenda}`}>
      <T size={22} weight="900">{p.ml}ml</T>
      <T size={12} weight="700" align="center">{p.legenda.toUpperCase()}</T>
      <View style={estilos.copo}>
        <MaterialCommunityIcons name={p.icone} size={56} color={cores.aguaEscuro} />
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  linhaBotoes: { flexDirection: "row", alignItems: "flex-end", marginVertical: 20, gap: 8, width: "100%" },
  copo: { marginTop: 8, width: 96, height: 96, borderRadius: raio.g, backgroundColor: "white", alignItems: "center", justifyContent: "center", ...sombra },
  garrafa: {
    width: 110,
    height: 190,
    borderRadius: 30,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    borderWidth: 3,
    borderColor: cores.aguaEscuro,
    backgroundColor: "#E1F5FE",
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  agua: { backgroundColor: cores.agua, width: "100%" },
  textoGarrafa: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center" },
  outro: { marginTop: 10, backgroundColor: cores.sucesso, borderRadius: raio.m, paddingVertical: 10, paddingHorizontal: 12, alignItems: "center" },
  grafico: { flexDirection: "row", height: 130, gap: 6 },
  colunaFundo: { flex: 1, width: 26, backgroundColor: "#ECEFF1", borderRadius: 6, justifyContent: "flex-end", marginBottom: 4, overflow: "hidden" },
  fundoModal: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 20 },
  modal: { backgroundColor: "white", borderRadius: raio.g, padding: 20, maxWidth: 520, width: "100%", alignSelf: "center" },
});
