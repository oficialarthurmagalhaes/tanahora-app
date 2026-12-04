import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const EMERGENCIAS = [
  { nome: "SAMU", numero: "192", icone: "ambulance" as const, cor: "#E53935" },
  { nome: "BOMBEIROS", numero: "193", icone: "fire-truck" as const, cor: "#F57C00" },
  { nome: "POLÍCIA", numero: "190", icone: "police-badge" as const, cor: "#1565C0" },
];

export default function TelaSos() {
  const navigation = useNavigation();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel="Voltar">
          <Ionicons name="arrow-back-outline" size={30} color="black" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>SOS</Text>
        <View style={{ width: 30 }} />
      </View>

      <Text style={styles.subtitulo}>Toque para ligar</Text>

      <View style={styles.lista}>
        {EMERGENCIAS.map((e) => (
          <TouchableOpacity
            key={e.numero}
            style={[styles.botao, { backgroundColor: e.cor }]}
            onPress={() => Linking.openURL(`tel:${e.numero}`)}
            accessibilityLabel={`Ligar para ${e.nome}, ${e.numero}`}
          >
            <MaterialCommunityIcons name={e.icone} size={44} color="white" />
            <View>
              <Text style={styles.botaoNome}>{e.nome}</Text>
              <Text style={styles.botaoNumero}>{e.numero}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA" },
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
  headerTitle: { fontSize: 26, fontWeight: "bold", color: "#E53935" },
  subtitulo: { fontSize: 20, textAlign: "center", marginVertical: 20, color: "#444" },
  lista: { paddingHorizontal: 20, gap: 15 },
  botao: { flexDirection: "row", alignItems: "center", gap: 20, padding: 20, borderRadius: 20 },
  botaoNome: { fontSize: 24, fontWeight: "bold", color: "white" },
  botaoNumero: { fontSize: 32, fontWeight: "900", color: "white" },
});
