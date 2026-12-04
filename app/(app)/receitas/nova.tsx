// Cadastro/edição de receita médica
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Botao, Cabecalho, Campo, Tela, avisar, confirmar, estilos as ui } from "@/src/components/ui";
import { useAcoes, useColecao } from "@/src/hooks/useColecao";
import type { Receita } from "@/src/types";
import { formatarData, hoje, lerDataBr, mascaraData } from "@/src/utils/datas";

export default function FormReceita() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { itens } = useColecao<Receita>("receitas");
  const existente = id ? itens.find((r) => r.id === id) : undefined;
  const acoes = useAcoes();

  const [medico, setMedico] = useState("");
  const [crm, setCrm] = useState("");
  const [especialidade, setEspecialidade] = useState("");
  const [telefone, setTelefone] = useState("");
  const [data, setData] = useState(formatarData(hoje()));
  const [validade, setValidade] = useState("");
  const [medicamentos, setMedicamentos] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [preenchido, setPreenchido] = useState(false);

  useEffect(() => {
    if (!existente || preenchido) return;
    setMedico(existente.medico);
    setCrm(existente.crm ?? "");
    setEspecialidade(existente.especialidade ?? "");
    setTelefone(existente.telefone ?? "");
    setData(formatarData(existente.data));
    setValidade(formatarData(existente.validade));
    setMedicamentos(existente.medicamentos);
    setObservacoes(existente.observacoes ?? "");
    setPreenchido(true);
  }, [existente, preenchido]);

  const salvar = async () => {
    const e: Record<string, string> = {};
    if (!medico.trim()) e.medico = "Digite o nome do médico.";
    if (!medicamentos.trim()) e.medicamentos = "Informe os medicamentos da receita.";
    const d = lerDataBr(data);
    if (!d) e.data = "Data inválida. Use DD/MM/AAAA.";
    const v = validade.trim() ? lerDataBr(validade) : "";
    if (v === null) e.validade = "Data inválida. Use DD/MM/AAAA.";
    setErros(e);
    if (Object.keys(e).length) return;
    const dados = {
      medico: medico.trim().replace(/^dr\.?a?\.?\s+/i, ""),
      crm: crm.trim(),
      especialidade: especialidade.trim(),
      telefone: telefone.trim(),
      data: d!,
      validade: v || "",
      medicamentos: medicamentos.trim(),
      observacoes: observacoes.trim(),
    };
    try {
      if (existente) await acoes.atualizar<Receita>("receitas", existente.id, dados);
      else await acoes.adicionar<Receita>("receitas", { ...dados, criadoEm: Date.now() });
      router.back();
    } catch {
      avisar("Erro", "Não foi possível salvar a receita.");
    }
  };

  const excluir = async () => {
    if (existente && (await confirmar("Excluir receita", "Deseja excluir esta receita?", "Excluir"))) {
      await acoes.remover("receitas", existente.id);
      router.back();
    }
  };

  return (
    <Tela>
      <Cabecalho titulo={existente ? "EDITAR RECEITA" : "NOVA RECEITA"} />
      <View style={ui.conteudo}>
        <Campo rotulo="Nome do médico" value={medico} onChangeText={setMedico} placeholder="Ex.: João Silva" erro={erros.medico} />
        <Campo rotulo="Especialidade" value={especialidade} onChangeText={setEspecialidade} placeholder="Ex.: Cardiologista" />
        <Campo rotulo="CRM (opcional)" value={crm} onChangeText={setCrm} placeholder="Ex.: 12345/TO" />
        <Campo rotulo="Telefone do consultório (opcional)" value={telefone} onChangeText={setTelefone} keyboardType="phone-pad" placeholder="(63) 99999-9999" />
        <Campo rotulo="Data da receita" value={data} onChangeText={(t) => setData(mascaraData(t))} keyboardType="number-pad" maxLength={10} erro={erros.data} />
        <Campo rotulo="Válida até (opcional)" value={validade} onChangeText={(t) => setValidade(mascaraData(t))} keyboardType="number-pad" maxLength={10} placeholder="DD/MM/AAAA" erro={erros.validade} />
        <Campo rotulo="Medicamentos receitados" value={medicamentos} onChangeText={setMedicamentos} multiline placeholder="Ex.: Losartana 50mg – 1 comprimido de manhã" erro={erros.medicamentos} />
        <Campo rotulo="Observações" value={observacoes} onChangeText={setObservacoes} multiline />
        <Botao titulo={existente ? "SALVAR ALTERAÇÕES" : "SALVAR RECEITA"} icone="content-save" onPress={salvar} />
        {existente && <Botao titulo="EXCLUIR RECEITA" variante="contorno" icone="trash-can-outline" onPress={excluir} estilo={{ marginTop: 14 }} />}
      </View>
    </Tela>
  );
}
