// Preferências de acessibilidade guardadas no aparelho (RNF001):
// tamanho da letra e alto contraste.
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export type TamanhoFonte = "normal" | "grande" | "muito-grande";

export const ESCALAS: Record<TamanhoFonte, number> = {
  normal: 1,
  grande: 1.15,
  "muito-grande": 1.3,
};

interface Configuracoes {
  tamanhoFonte: TamanhoFonte;
  escala: number;
  altoContraste: boolean;
  definirTamanhoFonte: (t: TamanhoFonte) => void;
  definirAltoContraste: (v: boolean) => void;
}

const CHAVE = "tanahora:configuracoes";

const Ctx = createContext<Configuracoes>({
  tamanhoFonte: "normal",
  escala: 1,
  altoContraste: false,
  definirTamanhoFonte: () => {},
  definirAltoContraste: () => {},
});

export function ConfiguracoesProvider({ children }: { children: React.ReactNode }) {
  const [tamanhoFonte, setTamanho] = useState<TamanhoFonte>("normal");
  const [altoContraste, setContraste] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CHAVE).then((v) => {
      if (!v) return;
      const c = JSON.parse(v);
      if (c.tamanhoFonte in ESCALAS) setTamanho(c.tamanhoFonte);
      setContraste(!!c.altoContraste);
    });
  }, []);

  const salvar = (t: TamanhoFonte, c: boolean) =>
    AsyncStorage.setItem(CHAVE, JSON.stringify({ tamanhoFonte: t, altoContraste: c }));

  return (
    <Ctx.Provider
      value={{
        tamanhoFonte,
        escala: ESCALAS[tamanhoFonte],
        altoContraste,
        definirTamanhoFonte: (t) => {
          setTamanho(t);
          salvar(t, altoContraste);
        },
        definirAltoContraste: (v) => {
          setContraste(v);
          salvar(tamanhoFonte, v);
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useConfiguracoes = () => useContext(Ctx);
