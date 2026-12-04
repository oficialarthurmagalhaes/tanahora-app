// Agendar/editar consulta
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Aviso, Botao, Cabecalho, Campo, SeletorHora, Tela, avisar, confirmar, estilos as ui } from "@/src/components/ui";
import { useAcoes, useColecao } from "@/src/hooks/useColecao";
import { suportaNotificacoes } from "@/src/services/notificacoes";
import type { Consulta } from "@/src/types";
import { formatarData, lerDataBr, mascaraData } from "@/src/utils/datas";

export default function FormConsulta() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { itens } = useColecao<Consulta>("consultas");
  const existente = id ? itens.find((c) => c.id === id) : undefined;
  const acoes = useAcoes();
  const [titulo, setTitulo] = useState("");
  const [medico, setMedico] = useState("");
  const [local, setLocal] = useState("");
  const [data, setData] = useState("");
  const [hora, setHora] = useState("09:00");
  const [observacoes, setObservacoes] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [preenchido, setPreenchido] = useState(false);

  useEffect(() => {
    if (!existente || preenchido) return;
    setTitulo(existente.titulo);
    setMedico(existente.medico ?? "");
    setLocal(existente.local ?? "");
    setData(formatarData(existente.data));
    setHora(existente.hora);
    setObservacoes(existente.observacoes ?? "");
    setPreenchido(true);
  }, [existente, preenchido]);

  const salvar = async () => {
    const e: Record<string, string> = {};
    if (!titulo.trim()) e.titulo = "Ex.: Cardiologista, exame de sangue...";
    const d = lerDataBr(data);
    if (!d) e.data = "Data inválida. Use DD/MM/AAAA.";
    setErros(e);
    if (Object.keys(e).length) return;
    const dados = { titulo: titulo.trim(), medico: medico.trim(), local: local.trim(), data: d!, hora, observacoes: observacoes.trim() };
    try {
      if (existente) await acoes.atualizar<Consulta>("consultas", existente.id, dados);
      else await acoes.adicionar<Consulta>("consultas", { ...dados, criadoEm: Date.now() });
      router.back();
    } catch {
      avisar("Erro", "Não foi possível salvar a consulta.");
    }
  };

  const excluir = async () => {
    if (existente && (await confirmar("Excluir consulta", "Deseja excluir esta consulta?", "Excluir"))) {
      await acoes.remover("consultas", existente.id);
      router.back();
    }
  };

  return (
    <Tela>
      <Cabecalho titulo={existente ? "EDITAR CONSULTA" : "NOVA CONSULTA"} />
      <View style={ui.conteudo}>
        <Campo rotulo="O que é?" value={titulo} onChangeText={setTitulo} placeholder="Ex.: Cardiologista (retorno)" erro={erros.titulo} />
        <Campo rotulo="Data" value={data} onChangeText={(t) => setData(mascaraData(t))} keyboardType="number-pad" placeholder="DD/MM/AAAA" maxLength={10} erro={erros.data} />
        <SeletorHora rotulo="Horário" valor={hora} aoMudar={setHora} />
        <Campo rotulo="Médico (opcional)" value={medico} onChangeText={setMedico} />
        <Campo rotulo="Local (opcional)" value={local} onChangeText={setLocal} placeholder="Ex.: Hospital Regional, sala 3" />
        <Campo rotulo="Observações" value={observacoes} onChangeText={setObservacoes} multiline placeholder="Ex.: levar exames, ir em jejum" />
        {suportaNotificacoes && <Aviso texto="Você receberá um lembrete na véspera (18h) e 2 horas antes." />}
        <Botao titulo="SALVAR CONSULTA" icone="content-save" onPress={salvar} />
        {existente && <Botao titulo="EXCLUIR CONSULTA" variante="contorno" icone="trash-can-outline" onPress={excluir} estilo={{ marginTop: 14 }} />}
      </View>
    </Tela>
  );
}
