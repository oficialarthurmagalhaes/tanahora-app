import { FontAwesome5, Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const ALTURA_RODAPE = 80;

/** Altura que o conteúdo precisa deixar livre embaixo para não ficar atrás do rodapé. */
export function useEspacoDoRodape() {
  const insets = useSafeAreaInsets();
  return ALTURA_RODAPE + insets.bottom;
}

/**
 * Rodapé com os atalhos ATIVIDADE e ÁGUA.
 * Fica acima da barra de navegação do Android (gestos ou botões), usando a área segura de baixo.
 */
export function Rodape({ ativo, centro }: { ativo?: "atividade" | "agua"; centro?: ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.footer, { height: ALTURA_RODAPE + insets.bottom, paddingBottom: insets.bottom }]}>
      <TouchableOpacity
        style={styles.footerItem}
        onPress={() => ativo !== "atividade" && router.navigate("/lista-atividades" as any)}
        accessibilityLabel="Atividades"
        accessibilityState={{ selected: ativo === "atividade" }}
      >
        <FontAwesome5 name="dumbbell" size={28} color="black" />
        <Text style={styles.footerText}>ATIVIDADE</Text>
      </TouchableOpacity>

      {centro ? (
        <View style={styles.centro}>
          <View style={styles.centroBotao}>{centro}</View>
        </View>
      ) : (
        <View style={styles.divider} />
      )}

      <TouchableOpacity
        style={styles.footerItem}
        onPress={() => ativo !== "agua" && router.navigate("/tela-meta-agua" as any)}
        accessibilityLabel="Meta de água"
        accessibilityState={{ selected: ativo === "agua" }}
      >
        <Ionicons name="water-outline" size={30} color="black" />
        <Text style={styles.footerText}>ÁGUA</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: "row",
    backgroundColor: "#FFD180",
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  footerItem: { flex: 1, alignItems: "center", justifyContent: "center" },
  footerText: { fontSize: 14, fontWeight: "bold", marginTop: 5 },
  divider: { width: 1, height: "60%", backgroundColor: "#333", opacity: 0.2 },
  centro: { width: 120, height: ALTURA_RODAPE, alignSelf: "flex-start", alignItems: "center" },
  centroBotao: { position: "absolute", top: -45 },
});
