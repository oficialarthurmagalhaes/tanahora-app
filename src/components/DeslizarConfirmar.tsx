// "Deslize para confirmar que tomou" (protótipo 3.3.2).
// Deslizar evita confirmações acidentais; há também um botão alternativo
// para quem tem dificuldade motora (acessibilidade).
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useRef, useState } from "react";
import { Animated, LayoutChangeEvent, PanResponder, StyleSheet, View } from "react-native";
import { T } from "./T";

const LARGURA_PEGADOR = 96;

export function DeslizarConfirmar({ texto, aoConfirmar }: { texto: string; aoConfirmar: () => void }) {
  const [largura, setLargura] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const max = Math.max(0, largura - LARGURA_PEGADOR - 10);
  const maxRef = useRef(0);
  maxRef.current = max;
  const confirmarRef = useRef(aoConfirmar);
  confirmarRef.current = aoConfirmar;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => x.setValue(Math.max(0, Math.min(g.dx, maxRef.current))),
      onPanResponderRelease: (_, g) => {
        if (g.dx >= maxRef.current * 0.85) {
          Animated.timing(x, { toValue: maxRef.current, duration: 120, useNativeDriver: false }).start(() => {
            confirmarRef.current();
            x.setValue(0);
          });
        } else {
          Animated.spring(x, { toValue: 0, useNativeDriver: false }).start();
        }
      },
    }),
  ).current;

  return (
    <View style={{ width: "100%", alignItems: "center" }}>
      <T size={15} weight="800" style={{ marginBottom: 10 }}>
        {texto} →
      </T>
      <View
        style={estilos.trilho}
        onLayout={(e: LayoutChangeEvent) => setLargura(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={texto}
        accessibilityActions={[{ name: "activate", label: "Confirmar" }]}
        onAccessibilityAction={() => aoConfirmar()}
      >
        <Animated.View style={[estilos.pegador, { transform: [{ translateX: x }] }]} {...pan.panHandlers}>
          <MaterialCommunityIcons name="chevron-double-right" size={36} color="#3949AB" />
        </Animated.View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  trilho: {
    width: "100%",
    height: 70,
    borderRadius: 35,
    backgroundColor: "rgba(0,0,0,0.12)",
    padding: 5,
    justifyContent: "center",
  },
  pegador: {
    width: LARGURA_PEGADOR,
    height: 60,
    borderRadius: 30,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
});
