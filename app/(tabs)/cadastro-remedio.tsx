import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import { Alert, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { adicionarMedicamento } from "@/src/services/medicamentos";
import { agendarAlarmesDoMedicamento, pedirPermissaoNotificacoes } from "@/src/services/notificacoes";
import {
  INTERVALOS_HORAS,
  formatarHorario,
  formatarIntervalo,
  horariosDoDia,
  mascararHorario,
  parseHorario,
} from "@/src/utils/doses";

export default function CadastroMedicamento() {
  const [nome, setNome] = useState("");
  const [dosagem, setDosagem] = useState("");
  const [horario, setHorario] = useState("");
  const [intervaloHoras, setIntervaloHoras] = useState<number | null>(null);
  const [duracao, setDuracao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  //Para utilizar a navegação para a tela anterior
  const navigation = useNavigation();

  useEffect(() => {
    return () => {
      if (successTimer.current) {
        clearTimeout(successTimer.current);
      }
    };
  }, []);

  const showMessage = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const horarioValido = parseHorario(horario);
  const previa =
    horarioValido && intervaloHoras
      ? horariosDoDia(formatarHorario(horarioValido), intervaloHoras).map(formatarHorario)
      : [];

  const handleCadastro = async () => {
    if (!nome.trim() || !dosagem.trim() || !horario || !intervaloHoras) {
      showMessage("Erro", "Preencha todos os campos!");
      return;
    }
    if (!horarioValido) {
      showMessage("Horário inválido", "Digite o horário no formato 08:00.");
      return;
    }

    setSalvando(true);
    try {
      const med = await adicionarMedicamento({
        nome: nome.trim(),
        dosagem: dosagem.trim(),
        horario: formatarHorario(horarioValido),
        intervaloHoras,
        intervalo: formatarIntervalo(intervaloHoras),
        duracao: duracao.trim() || "Uso contínuo",
      });

      let aviso = "";
      if (Platform.OS !== "web") {
        if (await pedirPermissaoNotificacoes()) {
          await agendarAlarmesDoMedicamento(med);
          aviso = ` Alarmes às ${previa.join(", ")}.`;
        } else {
          aviso = " Ative as notificações do app para receber os alarmes.";
        }
      }

      setSuccessMessage(`Medicamento cadastrado!${aviso}`);
      if (successTimer.current) {
        clearTimeout(successTimer.current);
      }
      successTimer.current = setTimeout(() => {
        setSuccessMessage("");
      }, 5000);
      // Limpar campos
      setNome("");
      setDosagem("");
      setHorario("");
      setIntervaloHoras(null);
      setDuracao("");
    } catch (e) {
      console.error("Erro ao adicionar: ", e);
      showMessage("Erro", "Não foi possível salvar o medicamento.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />

      {/* Cabeçalho*/}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel="Voltar">
          <Ionicons name="arrow-back-outline" size={36} color="black" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>NOVO REMÉDIO</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.menuList} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>NOME DO MEDICAMENTO</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Dipirona"
          value={nome}
          onChangeText={setNome}
          autoCapitalize="words"
        />
        <Text style={styles.label}>DOSAGEM</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: 1 comprimido de 20mg"
          value={dosagem}
          onChangeText={setDosagem}
        />
        <Text style={styles.label}>HORÁRIO DA PRIMEIRA DOSE</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: 08:00"
          value={horario}
          onChangeText={(t) => setHorario(mascararHorario(t))}
          keyboardType="number-pad"
          maxLength={5}
        />
        <Text style={styles.label}>INTERVALO</Text>
        <View style={styles.chips}>
          {INTERVALOS_HORAS.map((h) => {
            const ativo = intervaloHoras === h;
            return (
              <TouchableOpacity
                key={h}
                style={[styles.chip, ativo && styles.chipAtivo]}
                onPress={() => setIntervaloHoras(h)}
                accessibilityState={{ selected: ativo }}
              >
                <Text style={[styles.chipText, ativo && styles.chipTextAtivo]}>
                  {h === 24 ? "1x ao dia" : `${h} em ${h}h`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>DURAÇÃO DO TRATAMENTO</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: 7 dias (vazio = uso contínuo)"
          value={duracao}
          onChangeText={setDuracao}
        />

        {previa.length > 0 ? (
          <Text style={styles.previa}>Alarmes todos os dias às: {previa.join(", ")}</Text>
        ) : null}

        <TouchableOpacity
          style={[styles.buttonCadastrar, salvando && { opacity: 0.6 }]}
          onPress={handleCadastro}
          disabled={salvando}
        >
          <Text style={styles.text}>{salvando ? "SALVANDO..." : "CADASTRAR MEDICAMENTO"}</Text>
          <Ionicons name="add-circle" size={24} color="#f0f0f0" />
        </TouchableOpacity>
        {successMessage ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{successMessage}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 20,
    backgroundColor: "#FFECC7",
    paddingBottom: 30,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    marginBottom: 20,
  },
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#333" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 15 },
  chip: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: "white",
    borderWidth: 2,
    borderColor: "#ddd",
  },
  chipAtivo: { backgroundColor: "#E53935", borderColor: "#E53935" },
  chipText: { fontSize: 18, fontWeight: "600", color: "#333" },
  chipTextAtivo: { color: "white" },
  previa: { fontSize: 16, color: "#444", marginBottom: 5, paddingHorizontal: 5 },
  sosButton: {
    backgroundColor: "#E53935",
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
  },
  sosText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 18,
  },
  greetingContainer: {
    flex: 1,
    marginLeft: 15,
  },
  greetingTitle: {
    fontSize: 28,
    color: "#333",
  },
  userName: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#333",
  },
  avatarPlaceholder: {
    width: 65,
    height: 65,
    borderRadius: 32.5,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#eee",
  },
  subGreeting: {
    fontSize: 20,
    textAlign: "center",
    marginVertical: 20,
    color: "#444",
  },
  menuList: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  card: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 20,
    padding: 15,
    marginBottom: 15,
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  iconContainer: {
    width: 70,
    height: 70,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  cardTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#222",
  },
  cardSubtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: "60%",
    backgroundColor: "#333",
    opacity: 0.2,
  },
  label: {
    flexDirection: "row",
    padding: 15,
    marginBottom: 1,
    alignItems: "center",
    elevation: 2,
    fontSize: 18,
    fontWeight: "800",
    color: "#222",
  },
  input: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    marginBottom: 15,
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    fontSize: 18,
  },
  buttonCadastrar: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    marginTop: 15,
    backgroundColor: "#E53935",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  successBox: {
    marginTop: 12,
    backgroundColor: "#d4edda",
    borderColor: "#28a745",
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 15,
  },
  successText: {
    color: "#155724",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  text: {
    color: "white",
    fontWeight: "bold",
    fontSize: 18,
  },
});
