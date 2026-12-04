import { FontAwesome5, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Animated, Dimensions, PanResponder, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useIrParaInicio, useVoltar } from "@/src/components/BotoesVoltar";

import { ouvirMedicamentos, registrarDoseTomada } from "@/src/services/medicamentos";
import type { Medicamento } from "@/src/types/medicamento";
import { formatarHorario, proximaDose, proximaDoseGeral } from "@/src/utils/doses";

const { width } = Dimensions.get("window");
const TRACK_WIDTH = width * 0.8;
const THUMB_WIDTH = 100;
const TRACK_PADDING = 5;
const MAX_SLIDE = TRACK_WIDTH - THUMB_WIDTH - TRACK_PADDING * 2;

/** Botão de deslizar para confirmar que tomou o remédio. */
function DeslizarParaConfirmar({ onConfirmar, desativado }: { onConfirmar: () => void; desativado?: boolean }) {
  const [x] = useState(() => new Animated.Value(0));
  const [chegouAoFim, setChegouAoFim] = useState(false);

  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => x.setValue(Math.max(0, Math.min(MAX_SLIDE, g.dx))),
      onPanResponderRelease: (_, g) => {
        if (g.dx >= MAX_SLIDE * 0.85) {
          Animated.timing(x, { toValue: MAX_SLIDE, duration: 100, useNativeDriver: false }).start(() =>
            setChegouAoFim(true)
          );
        } else {
          Animated.spring(x, { toValue: 0, useNativeDriver: false }).start();
        }
      },
    })
  );

  useEffect(() => {
    if (chegouAoFim) onConfirmar();
  }, [chegouAoFim, onConfirmar]);

  return (
    <View style={styles.track} pointerEvents={desativado ? "none" : "auto"}>
      <Animated.View style={[styles.thumb, { transform: [{ translateX: x }] }]} {...pan.panHandlers}>
        <MaterialCommunityIcons name="chevron-right" size={30} color="#5C6BC0" />
      </Animated.View>
    </View>
  );
}

export default function AlarmScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const [medicamentos, setMedicamentos] = useState<Medicamento[] | null>(null);
  const [agora, setAgora] = useState(() => new Date());
  const [confirmado, setConfirmado] = useState(false);

  useEffect(() => ouvirMedicamentos(setMedicamentos, () => setMedicamentos([])), []);

  // Atualiza o relógio a cada 30 segundos
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  // A dose mostrada fica fixa enquanto a tela estiver aberta,
  // para não pular para a próxima enquanto a pessoa ainda não confirmou.
  const [abertoEm] = useState(() => new Date(Date.now() - 60 * 60 * 1000));
  const alvo = useMemo(() => {
    if (!medicamentos) return null;
    if (id) {
      const med = medicamentos.find((m) => m.id === id);
      if (med) {
        const quando = proximaDose(med, abertoEm);
        return quando ? { medicamento: med, quando } : null;
      }
    }
    return proximaDoseGeral(medicamentos, new Date());
  }, [medicamentos, id, abertoEm]);

  const voltar = useVoltar();
  const irParaInicio = useIrParaInicio();

  const confirmar = async () => {
    if (!alvo) return;
    setConfirmado(true);
    try {
      await registrarDoseTomada(alvo.medicamento, alvo.quando);
    } catch (e) {
      console.error("Erro ao registrar dose:", e);
    }
    setTimeout(voltar, 2000);
  };

  if (medicamentos === null) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#3949AB" style={{ marginTop: 100 }} />
      </SafeAreaView>
    );
  }

  if (!alvo) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <Text style={styles.clockText}>{formatarHorario({ hora: agora.getHours(), minuto: agora.getMinutes() })}</Text>
          <Text style={styles.subtitle}>NENHUM REMÉDIO</Text>
        </View>
        <TouchableOpacity style={styles.botao} onPress={() => router.replace("/cadastro-remedio" as any)}>
          <Text style={styles.botaoText}>CADASTRAR REMÉDIO</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.botaoSecundario} onPress={voltar}>
          <Text style={styles.botaoSecundarioText}>Voltar</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const { medicamento, quando } = alvo;
  const horaDose = formatarHorario({ hora: quando.getHours(), minuto: quando.getMinutes() });
  const minutosAte = Math.round((quando.getTime() - agora.getTime()) / 60000);
  const subtitulo = minutosAte <= 0 ? "TÁ NA HORA!" : "PRÓXIMO REMÉDIO";

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <TouchableOpacity style={styles.inicio} onPress={irParaInicio} accessibilityLabel="Ir para a tela inicial">
        <Ionicons name="home-outline" size={30} color="#000" />
      </TouchableOpacity>
      <TouchableOpacity style={styles.fechar} onPress={voltar} accessibilityLabel="Fechar">
        <MaterialCommunityIcons name="close" size={32} color="#000" />
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={styles.clockText}>{horaDose}</Text>
        <Text style={styles.subtitle}>{subtitulo}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.medName}>{medicamento.nome.toUpperCase()}</Text>

        <View style={styles.imageContainer}>
          <MaterialCommunityIcons name="package-variant" size={80} color="#5C6BC0" />
          <MaterialCommunityIcons name="pill" size={80} color="#D1D1D1" />
        </View>

        <View style={styles.instructionContainer}>
          <Text style={styles.instructionText}>
            Tomar <Text style={styles.boldText}>{medicamento.dosagem}.</Text>
          </Text>
          <Text style={styles.medicalAdvice}>Siga a orientação do seu médico.</Text>
        </View>
      </View>

      <View style={styles.slideArea}>
        {confirmado ? (
          <View style={styles.confirmadoBox}>
            <MaterialCommunityIcons name="check-circle" size={40} color="#2E7D32" />
            <Text style={styles.confirmadoText}>Dose registrada!</Text>
          </View>
        ) : (
          <>
            <Text style={styles.slideInstructions}>DESLIZE PARA CONFIRMAR QUE TOMOU →</Text>
            <DeslizarParaConfirmar onConfirmar={confirmar} />
          </>
        )}
      </View>

      <View style={styles.handContainer} pointerEvents="none">
        <FontAwesome5 name="hand-holding" size={100} color="#F5CBA7" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8BBD0', // Rosa claro do fundo
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginTop: 60,
  },
  clockText: {
    fontSize: 100,
    fontWeight: 'bold',
    color: '#000',
  },
  subtitle: {
    fontSize: 28,
    fontWeight: '500',
    color: '#000',
    marginTop: -10,
  },
  card: {
    backgroundColor: 'white',
    width: width * 0.85,
    borderRadius: 25,
    padding: 30,
    marginTop: 40,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  medName: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#3949AB', // Azul escuro
    textAlign: 'center',
    marginBottom: 20,
  },
  imageContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 20,
  },
  instructionContainer: {
    marginTop: 10,
  },
  instructionText: {
    fontSize: 24,
    color: '#000',
    lineHeight: 32,
  },
  boldText: {
    fontWeight: 'bold',
  },
  medicalAdvice: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
  },
  slideArea: {
    marginTop: 'auto',
    marginBottom: 40,
    alignItems: 'center',
    width: '100%',
  },
  slideInstructions: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#000',
  },
  track: {
    width: TRACK_WIDTH,
    height: 60,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 30,
    justifyContent: 'center',
    padding: TRACK_PADDING,
  },
  thumb: {
    width: THUMB_WIDTH,
    height: 50,
    backgroundColor: 'white',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },
  inicio: { position: 'absolute', top: 10, left: 15, padding: 10, zIndex: 1 },
  fechar: { position: 'absolute', top: 10, right: 15, padding: 10, zIndex: 1 },
  confirmadoBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'white', padding: 15, borderRadius: 30 },
  confirmadoText: { fontSize: 22, fontWeight: 'bold', color: '#2E7D32' },
  botao: { marginTop: 40, backgroundColor: '#E53935', paddingVertical: 18, paddingHorizontal: 30, borderRadius: 12 },
  botaoText: { color: 'white', fontWeight: 'bold', fontSize: 20 },
  botaoSecundario: { marginTop: 20, padding: 10 },
  botaoSecundarioText: { fontSize: 18, color: '#333' },
  handContainer: {
    position: 'absolute',
    bottom: -20,
    right: 20,
    opacity: 0.6,
  }
});