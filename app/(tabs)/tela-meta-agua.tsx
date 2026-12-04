import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { db } from "@/src/config/firebase";

const META_COPOS = 8;
const ML_POR_COPO = 250;

function chaveDoDia(data = new Date()) {
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${data.getFullYear()}-${mes}-${dia}`;
}

export default function MetaAgua() {
  const navigation = useNavigation();
  const [copos, setCopos] = useState(0);
  const [hoje] = useState(chaveDoDia);

  // Lê e acompanha os copos de hoje no Firestore (coleção "agua", um documento por dia)
  useEffect(() => {
    return onSnapshot(
      doc(db, "agua", hoje),
      (snap) => {
        const valor = snap.data()?.copos;
        if (typeof valor === "number") setCopos(valor);
      },
      (e) => console.error("Erro ao ler meta de água:", e)
    );
  }, [hoje]);

  const alterar = (delta: number) => {
    const novo = Math.max(0, copos + delta);
    setCopos(novo);
    setDoc(doc(db, "agua", hoje), { copos: novo, meta: META_COPOS, atualizadoEm: new Date() }).catch((e) =>
      console.error("Erro ao salvar meta de água:", e)
    );
  };

  const progresso = Math.min(1, copos / META_COPOS);
  const metaBatida = copos >= META_COPOS;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel="Voltar">
          <Ionicons name="arrow-back-outline" size={30} color="black" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>META DE ÁGUA</Text>
        <View style={{ width: 30 }} />
      </View>

      <View style={styles.conteudo}>
        <Text style={styles.numero}>
          {copos}
          <Text style={styles.numeroMeta}> / {META_COPOS}</Text>
        </Text>
        <Text style={styles.legenda}>copos hoje ({copos * ML_POR_COPO} ml de {META_COPOS * ML_POR_COPO} ml)</Text>

        <View style={styles.barra}>
          <View style={[styles.barraCheia, { width: `${progresso * 100}%` }]} />
        </View>

        <View style={styles.copos}>
          {Array.from({ length: META_COPOS }, (_, i) => (
            <MaterialCommunityIcons
              key={i}
              name={i < copos ? "cup-water" : "cup-outline"}
              size={44}
              color={i < copos ? "#0288D1" : "#B0BEC5"}
            />
          ))}
        </View>

        {metaBatida ? <Text style={styles.parabens}>Parabéns! Meta do dia cumprida 🎉</Text> : null}

        <TouchableOpacity style={styles.botaoBeber} onPress={() => alterar(1)} accessibilityLabel="Bebi um copo de água">
          <MaterialCommunityIcons name="plus" size={30} color="white" />
          <Text style={styles.botaoBeberText}>BEBI UM COPO</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.botaoDesfazer}
          onPress={() => alterar(-1)}
          disabled={copos === 0}
          accessibilityLabel="Tirar um copo"
        >
          <Text style={[styles.botaoDesfazerText, copos === 0 && { opacity: 0.4 }]}>Tirar um copo</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#E1F5FE" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: "#FFECC7",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#333" },
  conteudo: { flex: 1, alignItems: "center", padding: 20 },
  numero: { fontSize: 90, fontWeight: "bold", color: "#01579B", marginTop: 20 },
  numeroMeta: { fontSize: 40, color: "#4F83CC" },
  legenda: { fontSize: 18, color: "#333", marginBottom: 20 },
  barra: { width: "100%", height: 24, backgroundColor: "white", borderRadius: 12, overflow: "hidden" },
  barraCheia: { height: "100%", backgroundColor: "#0288D1", borderRadius: 12 },
  copos: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 12, marginVertical: 25 },
  parabens: { fontSize: 20, fontWeight: "bold", color: "#2E7D32", marginBottom: 15 },
  botaoBeber: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#0288D1",
    paddingVertical: 18,
    paddingHorizontal: 30,
    borderRadius: 14,
    marginTop: "auto",
  },
  botaoBeberText: { color: "white", fontSize: 22, fontWeight: "bold" },
  botaoDesfazer: { padding: 15, marginBottom: 10 },
  botaoDesfazerText: { fontSize: 18, color: "#333" },
});
