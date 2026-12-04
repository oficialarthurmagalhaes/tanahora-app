import { FontAwesome5, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { type ReactNode, useEffect, useState } from "react";
import { Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { aposLogin, authPronta, db } from "@/src/config/firebase";

const META_ML = 2000;
const ALTURA_GARRAFA = 260;

function chaveDoDia(data = new Date()) {
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${data.getFullYear()}-${mes}-${dia}`;
}

function formatarLitros(ml: number) {
  const litros = ml / 1000;
  return `${Number.isInteger(litros) ? litros : litros.toFixed(1).replace(".", ",")} ${litros === 1 ? "LITRO" : "LITROS"}`;
}

export default function MetaAgua() {
  const navigation = useNavigation();
  const router = useRouter();
  const [consumidoMl, setConsumidoMl] = useState(0);
  const [hoje] = useState(chaveDoDia);
  const [outroAberto, setOutroAberto] = useState(false);
  const [outroValor, setOutroValor] = useState("");

  // Lê e acompanha o consumo de hoje no Firestore (coleção "agua", um documento por dia)
  useEffect(() => {
    return aposLogin(() =>
      onSnapshot(
        doc(db, "agua", hoje),
        (snap) => {
          const valor = snap.data()?.consumidoMl;
          if (typeof valor === "number") setConsumidoMl(valor);
        },
        (e) => console.error("Erro ao ler meta de água:", e),
      ),
    );
  }, [hoje]);

  const adicionar = (ml: number) => {
    const novo = Math.max(0, consumidoMl + ml);
    setConsumidoMl(novo);
    authPronta
      .then(() =>
        setDoc(
          doc(db, "agua", hoje),
          { consumidoMl: novo, metaMl: META_ML, atualizadoEm: new Date() },
          { merge: true },
        ),
      )
      .catch((e) => console.error("Erro ao salvar consumo de água:", e));
  };

  const confirmarOutro = () => {
    const ml = parseInt(outroValor.replace(/\D/g, ""), 10);
    if (ml > 0) adicionar(ml);
    setOutroValor("");
    setOutroAberto(false);
  };

  const progresso = Math.min(1, consumidoMl / META_ML);
  const faltam = Math.max(0, META_ML - consumidoMl);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <TouchableOpacity style={styles.voltar} onPress={() => navigation.goBack()} accessibilityLabel="Voltar">
        <Ionicons name="arrow-back-outline" size={30} color="black" />
      </TouchableOpacity>

      <Text style={styles.titulo}>META DIÁRIA</Text>
      <Text style={styles.meta}>{formatarLitros(META_ML)}</Text>

      <View style={styles.linha}>
        <OpcaoCopo
          ml={350}
          legenda="(CANECA DE CAFÉ)"
          icone={<MaterialCommunityIcons name="cup" size={56} color="#3F51B5" />}
          onPress={() => adicionar(350)}
        />

        {/* Garrafa que enche conforme o consumo, com o botão de outro valor */}
        <View style={styles.garrafaArea}>
          <View style={styles.tampa} />
          <View style={styles.gargalo} />
          <View style={styles.garrafa} accessibilityLabel={`${consumidoMl} ml de ${META_ML} ml`}>
            <View style={[styles.agua, { height: `${progresso * 100}%` }]} />
            <Text style={styles.outroTexto}>OUTRO{"\n"}VALOR</Text>
            <TouchableOpacity
              style={styles.botaoOutro}
              onPress={() => setOutroAberto(true)}
              accessibilityLabel="Adicionar outro valor de água"
            >
              <MaterialCommunityIcons name="plus" size={56} color="white" />
            </TouchableOpacity>
          </View>
        </View>

        <OpcaoCopo
          ml={200}
          legenda="(COPO D'ÁGUA)"
          icone={<MaterialCommunityIcons name="cup-water" size={56} color="#29B6F6" />}
          onPress={() => adicionar(200)}
        />
      </View>

      <Text style={styles.status}>
        {faltam === 0 ? "Parabéns! Meta do dia cumprida 🎉" : `Você bebeu ${consumidoMl} ml. Faltam ${faltam} ml.`}
      </Text>
      {consumidoMl > 0 ? (
        <TouchableOpacity onPress={() => adicionar(-consumidoMl)} style={styles.zerar}>
          <Text style={styles.zerarTexto}>Zerar o dia</Text>
        </TouchableOpacity>
      ) : null}

      <View style={styles.footer}>
        <TouchableOpacity style={styles.footerItem} onPress={() => router.navigate("/lista-atividades" as any)}>
          <FontAwesome5 name="dumbbell" size={28} color="black" />
          <Text style={styles.footerText}>ATIVIDADE</Text>
        </TouchableOpacity>
        <View style={styles.divider} />
        <View style={styles.footerItem}>
          <Ionicons name="water-outline" size={30} color="black" />
          <Text style={styles.footerText}>ÁGUA</Text>
        </View>
      </View>

      <Modal visible={outroAberto} transparent animationType="fade" onRequestClose={() => setOutroAberto(false)}>
        <View style={styles.modalFundo}>
          <View style={styles.modalCaixa}>
            <Text style={styles.modalTitulo}>Quanto você bebeu?</Text>
            <TextInput
              style={styles.modalInput}
              value={outroValor}
              onChangeText={(t) => setOutroValor(t.replace(/\D/g, "").slice(0, 4))}
              keyboardType="number-pad"
              placeholder="Ex: 500"
              autoFocus
            />
            <Text style={styles.modalUnidade}>mililitros (ml)</Text>
            <View style={styles.modalBotoes}>
              <TouchableOpacity style={styles.modalCancelar} onPress={() => setOutroAberto(false)}>
                <Text style={styles.modalCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmar} onPress={confirmarOutro}>
                <Text style={styles.modalConfirmarTexto}>Adicionar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function OpcaoCopo({
  ml,
  legenda,
  icone,
  onPress,
}: {
  ml: number;
  legenda: string;
  icone: ReactNode;
  onPress: () => void;
}) {
  return (
    <View style={styles.opcao}>
      <Text style={styles.opcaoMl}>{ml}ml</Text>
      <Text style={styles.opcaoLegenda}>{legenda}</Text>
      <TouchableOpacity style={styles.opcaoBotao} onPress={onPress} accessibilityLabel={`Bebi ${ml} ml ${legenda}`}>
        {icone}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white", alignItems: "center" },
  voltar: { alignSelf: "flex-start", marginLeft: 15, marginTop: 10, padding: 5 },
  titulo: { fontSize: 46, fontWeight: "900", color: "#111" },
  meta: { fontSize: 40, fontWeight: "900", color: "#111", marginBottom: 20 },
  linha: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 10 },
  opcao: { alignItems: "center", width: 105, marginBottom: 20 },
  opcaoMl: { fontSize: 24, fontWeight: "900", color: "#111" },
  opcaoLegenda: { fontSize: 10, fontWeight: "bold", color: "#333", marginBottom: 8 },
  opcaoBotao: {
    width: 90,
    height: 90,
    borderRadius: 18,
    backgroundColor: "#ECEFF1",
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  garrafaArea: { alignItems: "center" },
  tampa: { width: 44, height: 18, backgroundColor: "#1565C0", borderRadius: 4 },
  gargalo: { width: 54, height: 22, backgroundColor: "#BBDEFB" },
  garrafa: {
    width: 110,
    height: ALTURA_GARRAFA,
    borderRadius: 30,
    backgroundColor: "#E3F2FD",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#90CAF9",
  },
  agua: { position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "#64B5F6" },
  outroTexto: { fontSize: 18, fontWeight: "900", color: "#0D2B4F", textAlign: "center", marginBottom: 10 },
  botaoOutro: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: "#8BC34A",
    justifyContent: "center",
    alignItems: "center",
  },
  status: { fontSize: 18, color: "#333", marginTop: 25, textAlign: "center", paddingHorizontal: 20 },
  zerar: { padding: 10 },
  zerarTexto: { fontSize: 16, color: "#666", textDecorationLine: "underline" },
  footer: {
    flexDirection: "row",
    height: 80,
    backgroundColor: "#FFD180",
    position: "absolute",
    bottom: 0,
    width: "100%",
    alignItems: "center",
  },
  footerItem: { flex: 1, alignItems: "center", justifyContent: "center" },
  footerText: { fontSize: 14, fontWeight: "bold", marginTop: 5 },
  divider: { width: 1, height: "60%", backgroundColor: "#333", opacity: 0.2 },
  modalFundo: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", alignItems: "center" },
  modalCaixa: { backgroundColor: "white", borderRadius: 20, padding: 25, width: "85%", alignItems: "center" },
  modalTitulo: { fontSize: 22, fontWeight: "bold", marginBottom: 15 },
  modalInput: {
    fontSize: 32,
    borderWidth: 2,
    borderColor: "#90CAF9",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
    width: "70%",
    textAlign: "center",
  },
  modalUnidade: { fontSize: 16, color: "#555", marginTop: 6 },
  modalBotoes: { flexDirection: "row", gap: 15, marginTop: 20 },
  modalCancelar: { paddingVertical: 14, paddingHorizontal: 20 },
  modalCancelarTexto: { fontSize: 18, color: "#333" },
  modalConfirmar: { backgroundColor: "#0288D1", paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12 },
  modalConfirmarTexto: { fontSize: 18, color: "white", fontWeight: "bold" },
});
