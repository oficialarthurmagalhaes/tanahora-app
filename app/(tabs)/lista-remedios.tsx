import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ouvirMedicamentos, removerMedicamento } from "@/src/services/medicamentos";
import { testarAlarme } from "@/src/services/notificacoes";
import type { Medicamento } from "@/src/types/medicamento";
import { formatarHorario, horariosDoDia, proximaDose } from "@/src/utils/doses";

function confirmar(titulo: string, mensagem: string, aoConfirmar: () => void) {
  if (Platform.OS === "web") {
    if (window.confirm(`${titulo}\n\n${mensagem}`)) aoConfirmar();
    return;
  }
  Alert.alert(titulo, mensagem, [
    { text: "Cancelar", style: "cancel" },
    { text: "Apagar", style: "destructive", onPress: aoConfirmar },
  ]);
}

function avisar(titulo: string, mensagem: string) {
  if (Platform.OS === "web") window.alert(`${titulo}\n\n${mensagem}`);
  else Alert.alert(titulo, mensagem);
}

export default function ListaMedicamentos() {
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(false);
  //Para utilizar a navegação entre telas
  const router = useRouter();
  //Para utilizar a navegação para tela anterior
  const navigation = useNavigation();

  useEffect(() => {
    // Listener em tempo real; é desligado ao sair da tela
    return ouvirMedicamentos(
      (lista) => {
        setMedicamentos(lista);
        setErro(false);
        setLoading(false);
      },
      () => {
        setErro(true);
        setLoading(false);
      }
    );
  }, []);

  const apagar = (item: Medicamento) =>
    confirmar("Apagar remédio", `Deseja apagar ${item.nome}? Os alarmes dele serão cancelados.`, () => {
      removerMedicamento(item.id).catch((e) => {
        console.error("Erro ao apagar:", e);
        avisar("Erro", "Não foi possível apagar o medicamento.");
      });
    });

  const testar = async () => {
    const primeiro = medicamentos[0];
    if (!primeiro) return;
    if (Platform.OS === "web") {
      router.push(`/alarme-remedio?id=${primeiro.id}` as any);
      return;
    }
    const ok = await testarAlarme(primeiro);
    avisar(
      ok ? "Alarme de teste" : "Notificações desativadas",
      ok
        ? "O alarme vai tocar em 5 segundos. Pode bloquear a tela."
        : "Ative as notificações do app nas configurações do celular."
    );
  };

  const renderItem = ({ item }: { item: Medicamento }) => {
    const proxima = proximaDose(item);
    const horarios = horariosDoDia(item.horario, item.intervaloHoras).map(formatarHorario);
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/alarme-remedio?id=${item.id}` as any)}
        accessibilityLabel={`${item.nome}, abrir alarme`}
      >
        <View style={[styles.iconContainer, { backgroundColor: "#E3F2FD" }]}>
          <Ionicons name="medical" size={30} color="#1976D2" />
        </View>

        <View style={styles.cardTextContainer}>
          <Text style={styles.cardTitle}>{item.nome}</Text>
          <Text style={styles.cardSubtitle}>Dosagem: {item.dosagem}</Text>

          <View style={styles.infoRow}>
            <Ionicons name="time-outline" size={14} color="#666" />
            <Text style={styles.infoText}> {item.intervalo}: {horarios.join(", ") || item.horario}</Text>
          </View>
          <Text style={styles.infoText}>Duração: {item.duracao}</Text>
          {proxima ? (
            <Text style={styles.proxima}>
              Próxima dose: {formatarHorario({ hora: proxima.getHours(), minuto: proxima.getMinutes() })}
            </Text>
          ) : null}
        </View>

        <TouchableOpacity onPress={() => apagar(item)} style={styles.botaoApagar} accessibilityLabel={`Apagar ${item.nome}`}>
          <Ionicons name="trash-outline" size={26} color="#E53935" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel="Voltar">
          <Ionicons name="arrow-back-outline" size={30} color="black" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>MEUS REMÉDIOS</Text>

        <TouchableOpacity
          style={styles.botaoCadastrarRemedio}
          onPress={() => router.navigate("/cadastro-remedio" as any)}
          accessibilityLabel="Cadastrar remédio"
        >
          <MaterialCommunityIcons name="plus" size={50} color="white" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#E53935" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={medicamentos}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {erro ? "Não foi possível carregar os remédios." : "Nenhum medicamento cadastrado."}
            </Text>
          }
          ListFooterComponent={
            medicamentos.length > 0 ? (
              <TouchableOpacity style={styles.botaoTestar} onPress={testar}>
                <Ionicons name="alarm-outline" size={22} color="#5C6BC0" />
                <Text style={styles.botaoTestarText}>Testar alarme</Text>
              </TouchableOpacity>
            ) : undefined
          }
        />
      )}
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
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#333" },
  listContent: { padding: 20 },
  card: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 15,
    padding: 15,
    marginBottom: 12,
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  botaoCadastrarRemedio: {
    backgroundColor: "#E53935",
    width: 60,
    height: 60,
    borderRadius: 35,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  cardTextContainer: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: "bold", color: "#333" },
  cardSubtitle: { fontSize: 14, color: "#666", marginTop: 2 },
  infoRow: { flexDirection: "row", alignItems: "center", marginTop: 5 },
  infoText: { fontSize: 13, color: "#888" },
  proxima: { fontSize: 15, fontWeight: "bold", color: "#E53935", marginTop: 4 },
  botaoApagar: { padding: 10 },
  botaoTestar: {
    flexDirection: "row",
    alignSelf: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    padding: 12,
  },
  botaoTestarText: { fontSize: 16, color: "#5C6BC0", fontWeight: "600" },
  emptyText: { textAlign: "center", marginTop: 50, color: "#999", fontSize: 16 }
});