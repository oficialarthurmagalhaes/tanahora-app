// RF005 – Listar medicamentos (com doses de hoje e controle de estoque)
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { T } from "@/src/components/T";
import {
  Aviso,
  BotaoAdicionar,
  Botao,
  Cabecalho,
  Carregando,
  Cartao,
  Opcoes,
  Tela,
  Vazio,
  estilos as ui,
} from "@/src/components/ui";
import { useColecao } from "@/src/hooks/useColecao";
import { cores } from "@/src/theme";
import type { ComId, Ingestao, Medicamento } from "@/src/types";
import { formatarData, hoje } from "@/src/utils/datas";
import {
  ativoNaData,
  descreverDose,
  descreverFrequencia,
  diasDeEstoque,
  dosesDoDia,
  horariosDoRemedio,
  ultimoDia,
} from "@/src/utils/doses";

export default function ListaRemedios() {
  const router = useRouter();
  const dia = hoje();
  const [aba, setAba] = useState<"hoje" | "todos">("hoje");
  const { itens: meds, carregando } = useColecao<Medicamento>("medicamentos");
  const { itens: ingestoes } = useColecao<Ingestao>("ingestoes", [{ campo: "data", op: "==", valor: dia }]);
  const doses = dosesDoDia(meds, dia, ingestoes);
  const ordenados = [...meds].sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome));
  const estoqueBaixo = meds.filter((m) => m.ativo && (diasDeEstoque(m) ?? 99) <= 5);

  return (
    <Tela>
      <Cabecalho
        titulo="MEUS REMÉDIOS"
        direita={<BotaoAdicionar rotulo="Adicionar remédio" onPress={() => router.push("/remedios/novo")} />}
      />
      <View style={ui.conteudo}>
        {carregando ? (
          <Carregando />
        ) : meds.length === 0 ? (
          <Vazio
            icone="pill"
            texto="Nenhum remédio cadastrado ainda. Toque no botão abaixo para adicionar o primeiro."
            acao={<Botao titulo="ADICIONAR REMÉDIO" icone="plus" onPress={() => router.push("/remedios/novo")} />}
          />
        ) : (
          <>
            {estoqueBaixo.map((m) => (
              <Aviso
                key={m.id}
                tipo="alerta"
                texto={`${m.nome}: o estoque acaba em ${diasDeEstoque(m)} dia(s). Providencie mais.`}
              />
            ))}
            <Opcoes
              opcoes={[
                { valor: "hoje", texto: "Doses de hoje" },
                { valor: "todos", texto: "Todos os remédios" },
              ]}
              valor={aba}
              aoMudar={setAba}
            />

            {aba === "hoje" &&
              (doses.length === 0 ? (
                <Vazio icone="check-all" texto="Nenhuma dose para hoje." />
              ) : (
                doses.map((d) => {
                  const tomado = d.ingestao?.status === "tomado";
                  const pulado = d.ingestao?.status === "pulado";
                  const atrasado = !d.ingestao && d.quando.getTime() < Date.now() - 5 * 60000;
                  return (
                    <Cartao
                      key={`${d.med.id}${d.horario}`}
                      onPress={() =>
                        router.push({ pathname: "/alarme", params: { med: d.med.id, h: d.horario, d: d.data } })
                      }
                      rotulo={`${d.horario}, ${d.med.nome}, ${tomado ? "tomado" : pulado ? "pulado" : atrasado ? "atrasado" : "pendente"}`}
                      estilo={{ opacity: tomado || pulado ? 0.7 : 1 }}
                    >
                      <View style={ui.linha}>
                        <T size={24} weight="900" style={{ minWidth: 78 }} numberOfLines={1}>{d.horario}</T>
                        <View style={[estilosCor(d.med.cor)]} />
                        <View style={{ flex: 1 }}>
                          <T size={19} weight="800">{d.med.nome}</T>
                          <T size={15} color={cores.textoSecundario}>{descreverDose(d.med)}</T>
                        </View>
                        <MaterialCommunityIcons
                          name={tomado ? "check-circle" : pulado ? "close-circle" : atrasado ? "alert-circle" : "clock-outline"}
                          size={34}
                          color={tomado ? cores.sucesso : pulado ? cores.textoSuave : atrasado ? cores.sos : cores.azul}
                        />
                      </View>
                    </Cartao>
                  );
                })
              ))}

            {aba === "todos" && ordenados.map((m) => <CartaoRemedio key={m.id} med={m} dia={dia} />)}
          </>
        )}
      </View>
    </Tela>
  );
}

const estilosCor = (cor?: string) => ({
  width: 14,
  height: 44,
  borderRadius: 7,
  backgroundColor: cor ?? "#BDBDBD",
});

function CartaoRemedio({ med, dia }: { med: ComId<Medicamento>; dia: string }) {
  const router = useRouter();
  const fim = ultimoDia(med);
  const ativoHoje = ativoNaData(med, dia);
  const estoque = diasDeEstoque(med);
  return (
    <Cartao>
      <Pressable
        onPress={() => router.push({ pathname: "/remedios/novo", params: { id: med.id } })}
        accessibilityRole="button"
        accessibilityLabel={`Editar ${med.nome}`}
      >
        <View style={ui.linha}>
          <View style={estilosCor(med.cor)} />
          <View style={{ flex: 1 }}>
            <T size={20} weight="900">{med.nome}</T>
            <T size={16} color={cores.textoSecundario}>{descreverDose(med)}</T>
          </View>
          <MaterialCommunityIcons name="pencil" size={28} color={cores.texto} />
        </View>
        <View style={{ marginTop: 10, gap: 4 }}>
          <Info icone="clock-outline" texto={horariosDoRemedio(med).join(" • ")} />
          <Info icone="repeat" texto={descreverFrequencia(med.intervaloHoras)} />
          <Info
            icone="calendar-range"
            texto={fim ? `De ${formatarData(med.dataInicio)} até ${formatarData(fim)}` : `Uso contínuo desde ${formatarData(med.dataInicio)}`}
          />
          {estoque !== null && <Info icone="package-variant" texto={`Estoque: ${med.estoque} (dura ~${estoque} dias)`} />}
          {!!med.observacoes && <Info icone="note-text-outline" texto={med.observacoes} />}
          {!med.ativo ? (
            <T size={15} weight="800" color={cores.textoSuave}>PAUSADO</T>
          ) : !ativoHoje ? (
            <T size={15} weight="800" color={cores.textoSuave}>FORA DO PERÍODO DE TRATAMENTO</T>
          ) : null}
        </View>
      </Pressable>
    </Cartao>
  );
}

function Info({ icone, texto }: { icone: keyof typeof MaterialCommunityIcons.glyphMap; texto: string }) {
  return (
    <View style={[ui.linha, { gap: 8 }]}>
      <MaterialCommunityIcons name={icone} size={20} color={cores.textoSuave} />
      <T size={15} color={cores.textoSecundario} style={{ flex: 1 }}>{texto}</T>
    </View>
  );
}
