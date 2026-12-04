// Calendário: consultas e retornos médicos, com lembrete automático
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { View } from "react-native";
import { T } from "@/src/components/T";
import { Botao, BotaoAdicionar, Cabecalho, Carregando, Cartao, Opcoes, Tela, Vazio, estilos as ui } from "@/src/components/ui";
import { useColecao } from "@/src/hooks/useColecao";
import { cores } from "@/src/theme";
import type { Consulta } from "@/src/types";
import { dataPorExtenso, diffDias, hoje } from "@/src/utils/datas";

export default function Calendario() {
  const router = useRouter();
  const dia = hoje();
  const [aba, setAba] = useState<"proximas" | "passadas">("proximas");
  const { itens, carregando } = useColecao<Consulta>("consultas");
  const ordenar = (a: Consulta, b: Consulta) => (a.data + a.hora).localeCompare(b.data + b.hora);
  const proximas = itens.filter((c) => c.data >= dia).sort(ordenar);
  const passadas = itens.filter((c) => c.data < dia).sort(ordenar).reverse();
  const lista = aba === "proximas" ? proximas : passadas;

  return (
    <Tela>
      <Cabecalho titulo="CALENDÁRIO" direita={<BotaoAdicionar rotulo="Agendar consulta" onPress={() => router.push("/calendario/nova")} />} />
      <View style={ui.conteudo}>
        <Opcoes
          valor={aba}
          aoMudar={setAba}
          opcoes={[
            { valor: "proximas", texto: `Próximas (${proximas.length})` },
            { valor: "passadas", texto: "Anteriores" },
          ]}
        />
        {carregando ? (
          <Carregando />
        ) : lista.length === 0 ? (
          <Vazio
            icone="calendar-blank"
            texto={aba === "proximas" ? "Nenhuma consulta marcada. Cadastre e o app avisa um dia antes e 2 horas antes." : "Nenhuma consulta anterior."}
            acao={aba === "proximas" ? <Botao titulo="AGENDAR CONSULTA" icone="plus" onPress={() => router.push("/calendario/nova")} /> : undefined}
          />
        ) : (
          lista.map((c) => {
            const faltam = diffDias(dia, c.data);
            return (
              <Cartao key={c.id} onPress={() => router.push({ pathname: "/calendario/nova", params: { id: c.id } })} rotulo={`${c.titulo}, ${dataPorExtenso(c.data)} às ${c.hora}`}>
                <View style={ui.linha}>
                  <View style={{ backgroundColor: cores.amareloFundo, borderRadius: 14, padding: 10, alignItems: "center", minWidth: 78 }}>
                    <T size={28} weight="900">{c.data.slice(8)}</T>
                    <T size={14} weight="800">{c.data.slice(5, 7)}/{c.data.slice(2, 4)}</T>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T size={19} weight="900">{c.titulo}</T>
                    <T size={16} color={cores.textoSecundario}>🕒 {c.hora}{c.medico ? ` • Dr(a). ${c.medico}` : ""}</T>
                    {!!c.local && <T size={15} color={cores.textoSecundario}>📍 {c.local}</T>}
                    {aba === "proximas" && (
                      <T size={15} weight="900" color={faltam <= 1 ? cores.primario : cores.azul}>
                        {faltam === 0 ? "HOJE" : faltam === 1 ? "AMANHÃ" : `Em ${faltam} dias`}
                      </T>
                    )}
                  </View>
                </View>
              </Cartao>
            );
          })
        )}
      </View>
    </Tela>
  );
}
