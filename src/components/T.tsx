// Texto com tamanho ajustável pelo usuário (RNF001 – ajuste de fonte).
import React from "react";
import { StyleSheet, Text, TextProps, TextStyle } from "react-native";
import { useConfiguracoes } from "../context/ConfiguracoesContext";
import { cores } from "../theme";

type Props = TextProps & {
  size?: number;
  weight?: TextStyle["fontWeight"];
  color?: string;
  align?: TextStyle["textAlign"];
};

export function T({ size = 18, weight = "400", color = cores.texto, align, style, ...rest }: Props) {
  const { escala, altoContraste } = useConfiguracoes();
  const tamanho = Math.round(size * escala);
  const cor = altoContraste && color !== "#FFFFFF" && color !== "white" ? "#000000" : color;
  const peso = altoContraste && (weight === "400" || weight === "normal") ? "600" : weight;
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      style={[
        { fontSize: tamanho, lineHeight: Math.round(tamanho * 1.3), fontWeight: peso, color: cor, textAlign: align },
        style,
      ]}
      {...rest}
    />
  );
}

export const estilosTexto = StyleSheet.create({ negrito: { fontWeight: "700" } });
