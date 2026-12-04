// Barra inferior do protótipo: ATIVIDADE | ÁGUA
import { FontAwesome5, Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cores } from "../theme";
import { T } from "./T";

export function BarraInferior() {
  const router = useRouter();
  const caminho = usePathname();
  const insets = useSafeAreaInsets();
  const Item = ({ rota, rotulo, icone }: { rota: "/exercicios" | "/agua"; rotulo: string; icone: React.ReactNode }) => {
    const ativo = caminho.startsWith(rota);
    return (
      <Pressable
        style={[estilos.item, ativo && estilos.ativo]}
        onPress={() => (ativo ? null : router.push(rota))}
        accessibilityRole="tab"
        accessibilityState={{ selected: ativo }}
        accessibilityLabel={rotulo}
      >
        {icone}
        <T size={15} weight="800">{rotulo}</T>
      </Pressable>
    );
  };
  return (
    <View style={[estilos.barra, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <Item rota="/exercicios" rotulo="ATIVIDADE" icone={<FontAwesome5 name="dumbbell" size={26} color="black" />} />
      <View style={estilos.divisor} />
      <Item rota="/agua" rotulo="ÁGUA" icone={<Ionicons name="water-outline" size={30} color="black" />} />
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    backgroundColor: cores.rodape,
    paddingTop: 8,
    alignItems: "center",
  },
  item: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 64, gap: 4, borderRadius: 12, marginHorizontal: 8 },
  ativo: { backgroundColor: "rgba(255,255,255,0.45)" },
  divisor: { width: 1, height: 44, backgroundColor: "rgba(0,0,0,0.2)" },
});
