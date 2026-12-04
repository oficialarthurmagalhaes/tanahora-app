// Cadastro/edição de contato de emergência
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Botao, Cabecalho, Campo, Opcoes, Tela, confirmar, estilos as ui } from "@/src/components/ui";
import { useAcoes, useColecao } from "@/src/hooks/useColecao";
import type { ContatoEmergencia } from "@/src/types";

const PARENTESCOS = ["Filho(a)", "Cônjuge", "Neto(a)", "Irmão(ã)", "Cuidador(a)", "Vizinho(a)", "Amigo(a)", "Outro"];

export default function FormContato() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { itens } = useColecao<ContatoEmergencia>("contatos");
  const existente = id ? itens.find((c) => c.id === id) : undefined;
  const acoes = useAcoes();
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [parentesco, setParentesco] = useState("Filho(a)");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [preenchido, setPreenchido] = useState(false);

  useEffect(() => {
    if (!existente || preenchido) return;
    setNome(existente.nome);
    setTelefone(existente.telefone);
    setParentesco(existente.parentesco ?? "Outro");
    setPreenchido(true);
  }, [existente, preenchido]);

  const salvar = async () => {
    const e: Record<string, string> = {};
    if (!nome.trim()) e.nome = "Digite o nome.";
    if (telefone.replace(/\D/g, "").length < 8) e.telefone = "Digite um telefone com DDD.";
    setErros(e);
    if (Object.keys(e).length) return;
    const dados = { nome: nome.trim(), telefone: telefone.trim(), parentesco };
    if (existente) await acoes.atualizar<ContatoEmergencia>("contatos", existente.id, dados);
    else await acoes.adicionar<ContatoEmergencia>("contatos", { ...dados, criadoEm: Date.now() });
    router.back();
  };

  const excluir = async () => {
    if (existente && (await confirmar("Excluir contato", `Remover ${existente.nome} dos contatos de emergência?`, "Excluir"))) {
      await acoes.remover("contatos", existente.id);
      router.back();
    }
  };

  return (
    <Tela>
      <Cabecalho titulo={existente ? "EDITAR CONTATO" : "NOVO CONTATO"} />
      <View style={ui.conteudo}>
        <Campo rotulo="Nome" value={nome} onChangeText={setNome} erro={erros.nome} autoComplete="name" />
        <Campo rotulo="Telefone (com DDD)" value={telefone} onChangeText={setTelefone} keyboardType="phone-pad" placeholder="(63) 99999-9999" erro={erros.telefone} />
        <Opcoes rotulo="Quem é?" valor={parentesco} aoMudar={setParentesco} opcoes={PARENTESCOS.map((p) => ({ valor: p, texto: p }))} />
        <Botao titulo="SALVAR CONTATO" icone="content-save" onPress={salvar} />
        {existente && <Botao titulo="EXCLUIR CONTATO" variante="contorno" icone="trash-can-outline" onPress={excluir} estilo={{ marginTop: 14 }} />}
      </View>
    </Tela>
  );
}
