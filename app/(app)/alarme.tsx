// RF007 – Tocar alarme e RF009 – Confirmar ingestão (protótipo 3.3.2)
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Platform, Vibration, View } from "react-native";
import { DeslizarConfirmar } from "@/src/components/DeslizarConfirmar";
import { T } from "@/src/components/T";
import { Aviso, Botao, Cabecalho, Cartao, Tela, Vazio, avisar, estilos as ui } from "@/src/components/ui";
import { useAcoes, useColecao } from "@/src/hooks/useColecao";
import { adiarDose, suportaNotificacoes } from "@/src/services/notificacoes";
import { cores } from "@/src/theme";
import type { Ingestao, Medicamento } from "@/src/types";
import { deIso, hoje, horaAtual } from "@/src/utils/datas";
import { chaveDose, descreverDose, proximaDose } from "@/src/utils/doses";

const ICONE_FORMA: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  comprimido: "pill",
  "cápsula": "pill",
  gotas: "eyedropper",
  xarope: "bottle-tonic-plus",
  "injeção": "needle",
  pomada: "lotion",
  "inalação": "spray",
  outro: "medical-bag",
};

export default function Alarme() {
  const router = useRouter();
  const p = useLocalSearchParams<{ med?: string; h?: string; d?: string; tocar?: string }>();
  const { itens: meds, carregando } = useColecao<Medicamento>("medicamentos");
  const dia = p.d || hoje();
  const { itens: ingestoes } = useColecao<Ingestao>("ingestoes", [{ campo: "data", op: "==", valor: dia }]);
  const acoes = useAcoes();
  const [feito, setFeito] = useState<"" | "tomado" | "pulado">("");

  // Vibra enquanto o alarme está aberto (vindo de uma notificação)
  useEffect(() => {
    if (p.tocar !== "1" || Platform.OS === "web") return;
    Vibration.vibrate([0, 800, 500, 800, 500, 800], true);
    const t = setTimeout(() => Vibration.cancel(), 30000);
    return () => {
      clearTimeout(t);
      Vibration.cancel();
    };
  }, [p.tocar]);

  // Qual dose mostrar: a da notificação ou a próxima pendente
  let med = p.med ? meds.find((m) => m.id === p.med) : undefined;
  let horario = p.h ?? "";
  let data = dia;
  if (!p.med && !carregando) {
    const prox = proximaDose(meds, ingestoes, hoje());
    if (prox) {
      med = prox.med;
      horario = prox.horario;
      data = prox.data;
    }
  }
  const registro = med ? ingestoes.find((i) => chaveDose(i.medicamentoId, i.data, i.horarioPrevisto) === chaveDose(med!.id, data, horario)) : undefined;
  const atrasado = med && !registro && deIso(data, horario).getTime() < Date.now() - 5 * 60000;

  const registrar = async (status: "tomado" | "pulado") => {
    if (!med) return;
    Vibration.cancel();
    try {
      await acoes.adicionar<Ingestao>("ingestoes", {
        medicamentoId: med.id,
        nome: med.nome,
        dosagem: descreverDose(med),
        data,
        horarioPrevisto: horario,
        registradoEm: Date.now(),
        status,
      });
      if (status === "tomado" && med.estoque != null) {
        await acoes.atualizar<Medicamento>("medicamentos", med.id, {
          estoque: Math.max(0, med.estoque - (med.quantidadePorDose || 1)),
        });
      }
      setFeito(status);
    } catch (e) {
      console.error(e);
      avisar("Erro", "Não foi possível registrar. Tente novamente.");
    }
  };

  const desfazer = async () => {
    if (!registro || !med) return;
    await acoes.remover("ingestoes", registro.id);
    if (registro.status === "tomado" && med.estoque != null) {
      await acoes.atualizar<Medicamento>("medicamentos", med.id, { estoque: med.estoque + (med.quantidadePorDose || 1) });
    }
    setFeito("");
  };

  const adiar = async () => {
    if (!med) return;
    Vibration.cancel();
    await adiarDose(med, horario, data, 10);
    avisar("Combinado!", "Vou te lembrar de novo em 10 minutos.");
    router.back();
  };

  if (!carregando && !med) {
    return (
      <Tela fundo={cores.alarme}>
        <Cabecalho titulo="ALARME" />
        <Vazio icone="check-decagram" texto="Nenhum remédio pendente. Tudo em dia!" />
      </Tela>
    );
  }

  if (feito) {
    return (
      <Tela fundo={feito === "tomado" ? cores.sucessoFundo : cores.alarme}>
        <View style={[ui.conteudo, { alignItems: "center", paddingTop: 80, gap: 18 }]}>
          <MaterialCommunityIcons
            name={feito === "tomado" ? "check-circle" : "debug-step-over"}
            size={140}
            color={feito === "tomado" ? cores.sucesso : cores.textoSecundario}
          />
          <T size={30} weight="900" align="center">
            {feito === "tomado" ? "Muito bem!" : "Dose pulada"}
          </T>
          <T size={20} align="center">
            {feito === "tomado"
              ? `Registramos que você tomou ${med?.nome} às ${horaAtual()}.`
              : "Registramos que esta dose foi pulada. Se tiver dúvidas, fale com seu médico."}
          </T>
          <Botao titulo="VOLTAR AO INÍCIO" icone="home" onPress={() => router.replace("/")} estilo={{ alignSelf: "stretch" }} />
        </View>
      </Tela>
    );
  }

  return (
    <Tela fundo={cores.alarme}>
      <Cabecalho titulo="" />
      {med && (
        <View style={[ui.conteudo, { alignItems: "center" }]}>
          <T size={96} weight="900" style={{ lineHeight: 110 }} accessibilityLabel={`Horário ${horario}`}>
            {horario}
          </T>
          <T size={26} weight="600" style={{ marginBottom: 18 }}>
            {registro ? "DOSE REGISTRADA" : atrasado ? "REMÉDIO ATRASADO" : data !== hoje() ? "AMANHÃ" : "PRÓXIMO REMÉDIO"}
          </T>

          <Cartao estilo={{ width: "100%", padding: 24, borderRadius: 26 }}>
            <T size={34} weight="900" color="#3949AB" align="center">
              {med.nome.toUpperCase()}
            </T>
            <View style={[ui.linha, { justifyContent: "center", marginVertical: 18, gap: 26 }]}>
              <View style={{ width: 22, height: 80, borderRadius: 11, backgroundColor: med.cor ?? "#BDBDBD" }} />
              <MaterialCommunityIcons name={ICONE_FORMA[med.forma] ?? "pill"} size={90} color={med.cor ?? "#5C6BC0"} />
            </View>
            <T size={24}>
              Tomar <T size={24} weight="900">{descreverDose(med)}</T>.
            </T>
            {!!med.observacoes && (
              <T size={18} weight="700" color={cores.textoSecundario} style={{ marginTop: 8 }}>
                {med.observacoes}
              </T>
            )}
            <T size={16} color={cores.textoSuave} style={{ marginTop: 10 }}>
              Siga a orientação do seu médico.
            </T>
          </Cartao>

          {registro ? (
            <View style={{ width: "100%", gap: 12 }}>
              <Aviso
                tipo="sucesso"
                texto={`${registro.status === "tomado" ? "Tomado" : "Pulado"} às ${horaAtual(new Date(registro.registradoEm))}.`}
              />
              <Botao titulo="DESFAZER REGISTRO" variante="contorno" icone="undo" onPress={desfazer} />
            </View>
          ) : (
            <View style={{ width: "100%", gap: 14, marginTop: 10 }}>
              <DeslizarConfirmar texto="DESLIZE PARA CONFIRMAR QUE TOMOU" aoConfirmar={() => registrar("tomado")} />
              <Botao titulo="JÁ TOMEI" variante="sucesso" icone="check" onPress={() => registrar("tomado")} />
              <View style={{ flexDirection: "row", gap: 12 }}>
                {suportaNotificacoes && (
                  <Botao titulo="Lembrar em 10 min" variante="contorno" icone="alarm-snooze" onPress={adiar} estilo={{ flex: 1 }} />
                )}
                <Botao titulo="Pular dose" variante="contorno" icone="debug-step-over" onPress={() => registrar("pulado")} estilo={{ flex: 1 }} />
              </View>
            </View>
          )}
        </View>
      )}
    </Tela>
  );
}
