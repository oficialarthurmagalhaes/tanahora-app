// Adicionar exercício à rotina diária
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { View } from "react-native";
import { T } from "@/src/components/T";
import { Botao, Cabecalho, Campo, Tela, estilos as ui } from "@/src/components/ui";
import { useAcoes } from "@/src/hooks/useColecao";
import { cores } from "@/src/theme";
import type { Exercicio } from "@/src/types";

const IDEIAS = [
  { nome: "Marcha parada", duracao: "3min", descricao: "Eleve os joelhos alternadamente, segurando numa cadeira." },
  { nome: "Elevação na ponta dos pés", duracao: "10 reps", descricao: "Ajuda no equilíbrio e na circulação." },
  { nome: "Respiração profunda", duracao: "5min", descricao: "Inspire pelo nariz, solte devagar pela boca." },
  { nome: "Abrir e fechar as mãos", duracao: "20 reps", descricao: "Mantém as mãos e dedos ágeis." },
];

export default function NovoExercicio() {
  const router = useRouter();
  const acoes = useAcoes();
  const [nome, setNome] = useState("");
  const [duracao, setDuracao] = useState("");
  const [descricao, setDescricao] = useState("");
  const [erro, setErro] = useState("");

  const salvar = async (e?: Omit<Exercicio, "criadoEm">) => {
    const dados = e ?? { nome: nome.trim(), duracao: duracao.trim(), descricao: descricao.trim() };
    if (!dados.nome) return setErro("Digite o nome do exercício.");
    await acoes.adicionar<Exercicio>("exercicios", { ...dados, duracao: dados.duracao || "—", criadoEm: Date.now() });
    router.back();
  };

  return (
    <Tela>
      <Cabecalho titulo="NOVO EXERCÍCIO" />
      <View style={ui.conteudo}>
        <Campo rotulo="Nome" value={nome} onChangeText={setNome} placeholder="Ex.: Caminhada leve" erro={erro} />
        <Campo rotulo="Duração ou repetições" value={duracao} onChangeText={setDuracao} placeholder="Ex.: 15min ou 10 reps" />
        <Campo rotulo="Descrição" value={descricao} onChangeText={setDescricao} placeholder="Ex.: Inicie o dia com movimento." multiline />
        <Botao titulo="ADICIONAR EXERCÍCIO" icone="plus" variante="sucesso" onPress={() => salvar()} />

        <T size={18} weight="900" style={{ marginTop: 28, marginBottom: 10 }}>OU ESCOLHA UMA IDEIA:</T>
        {IDEIAS.map((i) => (
          <Botao
            key={i.nome}
            titulo={`${i.nome} (${i.duracao})`}
            variante="contorno"
            icone="plus-circle-outline"
            onPress={() => salvar(i)}
            estilo={{ marginBottom: 10, justifyContent: "flex-start" }}
          />
        ))}
        <T size={14} color={cores.textoSuave}>Converse com seu médico antes de começar uma atividade física nova.</T>
      </View>
    </Tela>
  );
}
