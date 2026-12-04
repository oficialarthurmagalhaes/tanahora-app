import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Rodape, useEspacoDoRodape } from "@/src/components/Rodape";
import {
  adicionarExercicio,
  type Exercicio,
  hoje,
  marcarExercicio,
  ouvirExercicios,
  removerExercicio,
} from "@/src/services/exercicios";

function avisar(titulo: string, mensagem: string) {
  if (Platform.OS === "web") window.alert(`${titulo}\n\n${mensagem}`);
  else Alert.alert(titulo, mensagem);
}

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

export default function ListaExercicios() {
  const navigation = useNavigation();
  const espacoRodape = useEspacoDoRodape();
  const insets = useSafeAreaInsets();
  const [exercicios, setExercicios] = useState<Exercicio[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(false);

  const [formAberto, setFormAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [duracaoReps, setDuracaoReps] = useState("");
  const [descricao, setDescricao] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(
    () =>
      ouvirExercicios(
        (lista) => {
          setExercicios(lista);
          setErro(false);
          setLoading(false);
        },
        () => {
          setErro(true);
          setLoading(false);
        },
      ),
    [],
  );

  const dia = hoje();
  const feitos = exercicios.filter((e) => e.concluidoEm === dia).length;

  const alternar = (item: Exercicio) => {
    marcarExercicio(item, item.concluidoEm !== dia).catch((e) => {
      console.error("Erro ao atualizar exercício:", e);
      avisar("Erro", "Não foi possível atualizar o exercício.");
    });
  };

  const apagar = (item: Exercicio) =>
    confirmar("Apagar exercício", `Deseja apagar "${item.nome}"?`, () => {
      removerExercicio(item.id).catch((e) => {
        console.error("Erro ao apagar exercício:", e);
        avisar("Erro", "Não foi possível apagar o exercício.");
      });
    });

  const fecharForm = () => {
    setFormAberto(false);
    setNome("");
    setDuracaoReps("");
    setDescricao("");
  };

  const salvar = async () => {
    if (!nome.trim() || !duracaoReps.trim()) {
      avisar("Erro", "Preencha o nome e a duração ou repetições.");
      return;
    }
    setSalvando(true);
    try {
      await adicionarExercicio({ nome: nome.trim(), duracaoReps: duracaoReps.trim(), descricao: descricao.trim() });
      fecharForm();
    } catch (e) {
      console.error("Erro ao adicionar exercício:", e);
      avisar("Erro", "Não foi possível salvar o exercício.");
    } finally {
      setSalvando(false);
    }
  };

  const renderItem = ({ item }: { item: Exercicio }) => {
    const feito = item.concluidoEm === dia;
    return (
      <TouchableOpacity
        style={[styles.cardItem, feito && styles.cardFeito]}
        onPress={() => alternar(item)}
        onLongPress={() => apagar(item)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: feito }}
        accessibilityLabel={`${item.nome}, ${item.duracaoReps}`}
        accessibilityHint="Toque para marcar como feito. Segure para apagar."
      >
        <View style={[styles.check, feito && styles.checkFeito]}>
          {feito ? <Ionicons name="checkmark" size={40} color="white" /> : null}
        </View>
        <View style={styles.cardTextContainer}>
          <Text style={styles.cardTitle}>
            {item.nome} ({item.duracaoReps})
          </Text>
          {item.descricao ? <Text style={styles.cardSubtitle}>{item.descricao}</Text> : null}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <StatusBar style="dark" />

      <TouchableOpacity style={styles.voltar} onPress={() => navigation.goBack()} accessibilityLabel="Voltar">
        <Ionicons name="arrow-back-outline" size={30} color="black" />
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={styles.titulo}>TREINO DE HOJE</Text>
        <Text style={styles.subtitulo}>SUA ROTINA DIÁRIA</Text>
        {exercicios.length > 0 ? (
          <Text style={styles.progresso}>
            {feitos} de {exercicios.length} feitos
          </Text>
        ) : null}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#7DB37D" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={exercicios}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, { paddingBottom: espacoRodape + 70 }]}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {erro
                ? "Não foi possível carregar os exercícios."
                : "Nenhum exercício ainda.\nToque em ADICIONAR EXERCÍCIO."}
            </Text>
          }
          ListFooterComponent={
            exercicios.length > 0 ? <Text style={styles.dica}>Segure um exercício para apagar.</Text> : undefined
          }
        />
      )}

      <Rodape
        ativo="atividade"
        centro={
          <TouchableOpacity
            style={styles.botaoAdicionar}
            onPress={() => setFormAberto(true)}
            accessibilityLabel="Adicionar exercício"
          >
            <Text style={styles.botaoAdicionarTexto}>ADICIONAR{"\n"}EXERCÍCIO</Text>
          </TouchableOpacity>
        }
      />

      <Modal visible={formAberto} transparent animationType="slide" onRequestClose={fecharForm}>
        <KeyboardAvoidingView style={styles.modalFundo} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={[styles.modalCaixa, { paddingBottom: 20 + insets.bottom }]}>
            <Text style={styles.modalTitulo}>NOVO EXERCÍCIO</Text>

            <Text style={styles.label}>NOME</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Caminhada leve"
              value={nome}
              onChangeText={setNome}
              autoCapitalize="sentences"
            />

            <Text style={styles.label}>DURAÇÃO OU REPETIÇÕES</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: 15min ou 10 reps"
              value={duracaoReps}
              onChangeText={setDuracaoReps}
            />

            <Text style={styles.label}>DESCRIÇÃO (OPCIONAL)</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Inicie o dia com movimento."
              value={descricao}
              onChangeText={setDescricao}
            />

            <View style={styles.modalBotoes}>
              <TouchableOpacity style={styles.modalCancelar} onPress={fecharForm}>
                <Text style={styles.modalCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSalvar, salvando && { opacity: 0.6 }]}
                onPress={salvar}
                disabled={salvando}
              >
                <Text style={styles.modalSalvarTexto}>{salvando ? "SALVANDO..." : "SALVAR"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "white" },
  voltar: { alignSelf: "flex-start", marginLeft: 10, marginTop: 5, padding: 5 },
  header: { alignItems: "center", paddingBottom: 10 },
  titulo: { fontSize: 38, fontWeight: "900", color: "#111" },
  subtitulo: { fontSize: 26, color: "#222", marginTop: 2 },
  progresso: { fontSize: 16, color: "#555", marginTop: 6 },
  listContent: { paddingHorizontal: 16, paddingTop: 5 },
  cardItem: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  cardFeito: { backgroundColor: "#F1F8E9" },
  check: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: "#ECEFF1",
    borderWidth: 2,
    borderColor: "#B0BEC5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  checkFeito: { backgroundColor: "#4CAF50", borderColor: "#4CAF50" },
  cardTextContainer: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: "bold", color: "#222" },
  cardSubtitle: { fontSize: 16, color: "#444", marginTop: 3 },
  emptyText: { textAlign: "center", marginTop: 50, color: "#777", fontSize: 18, lineHeight: 28 },
  dica: { textAlign: "center", color: "#888", fontSize: 14, marginTop: 4 },
  botaoAdicionar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#7DB37D",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: "white",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
  botaoAdicionarTexto: { color: "white", fontWeight: "bold", fontSize: 14, textAlign: "center" },
  modalFundo: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalCaixa: {
    backgroundColor: "#F5F7FA",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 20,
  },
  modalTitulo: { fontSize: 24, fontWeight: "bold", textAlign: "center", marginBottom: 10 },
  label: { fontSize: 16, fontWeight: "800", color: "#222", marginTop: 10, marginBottom: 6, marginLeft: 5 },
  input: {
    backgroundColor: "white",
    borderRadius: 15,
    padding: 16,
    fontSize: 18,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  modalBotoes: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 15, marginTop: 20 },
  modalCancelar: { padding: 14 },
  modalCancelarTexto: { fontSize: 18, color: "#333" },
  modalSalvar: { backgroundColor: "#7DB37D", paddingVertical: 14, paddingHorizontal: 30, borderRadius: 12 },
  modalSalvarTexto: { fontSize: 18, color: "white", fontWeight: "bold" },
});
