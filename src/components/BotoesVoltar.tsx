import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { type StyleProp, StyleSheet, TouchableOpacity, View, type ViewStyle } from "react-native";

/** Volta para a tela anterior; se não houver (ex.: aberto por um alarme), vai para a tela inicial. */
export function useVoltar() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace("/"));
}

/** Leva para a tela inicial, fechando as telas abertas no caminho. */
export function useIrParaInicio() {
  const router = useRouter();
  return () => (router.canDismiss() ? router.dismissTo("/") : router.replace("/"));
}

/** Botões de voltar e de ir para a tela inicial, lado a lado. */
export function BotoesVoltar({ style, cor = "black" }: { style?: StyleProp<ViewStyle>; cor?: string }) {
  const voltar = useVoltar();
  const irParaInicio = useIrParaInicio();
  return (
    <View style={[styles.linha, style]}>
      <TouchableOpacity onPress={voltar} style={styles.botao} accessibilityRole="button" accessibilityLabel="Voltar">
        <Ionicons name="arrow-back-outline" size={30} color={cor} />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={irParaInicio}
        style={styles.botao}
        accessibilityRole="button"
        accessibilityLabel="Ir para a tela inicial"
      >
        <Ionicons name="home-outline" size={28} color={cor} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: "row", alignItems: "center", gap: 6 },
  botao: { padding: 6 },
});
