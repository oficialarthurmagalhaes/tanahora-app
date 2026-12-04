// RF006 – Adicionar medicamento (também usada para editar/excluir)
// Campos: nome, dosagem, frequência e duração do tratamento.
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { T } from "@/src/components/T";
import {
  Aviso,
  Botao,
  Cabecalho,
  Campo,
  Opcoes,
  SeletorHora,
  Tela,
  avisar,
  confirmar,
  estilos as ui,
} from "@/src/components/ui";
import { buscarMedicamentos } from "@/src/data/medicamentosComuns";
import { useAcoes, useColecao } from "@/src/hooks/useColecao";
import { cores, coresRemedio } from "@/src/theme";
import type { FormaRemedio, Medicamento } from "@/src/types";
import { formatarData, hoje, lerDataBr, mascaraData } from "@/src/utils/datas";
import { descreverDose, horariosDoRemedio } from "@/src/utils/doses";

const FORMAS: FormaRemedio[] = ["comprimido", "cápsula", "gotas", "xarope", "injeção", "pomada", "inalação", "outro"];
const DURACOES = [
  { valor: 0, texto: "Uso contínuo" },
  { valor: 5, texto: "5 dias" },
  { valor: 7, texto: "7 dias" },
  { valor: 10, texto: "10 dias" },
  { valor: 14, texto: "14 dias" },
  { valor: 30, texto: "30 dias" },
  { valor: -1, texto: "Outro" },
];

export default function FormRemedio() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { itens: meds } = useColecao<Medicamento>("medicamentos");
  const acoes = useAcoes();
  const existente = id ? meds.find((m) => m.id === id) : undefined;

  const [nome, setNome] = useState("");
  const [dosagem, setDosagem] = useState("");
  const [forma, setForma] = useState<FormaRemedio>("comprimido");
  const [quantidade, setQuantidade] = useState(1);
  const [horario, setHorario] = useState("08:00");
  const [intervalo, setIntervalo] = useState(24);
  const [dataInicio, setDataInicio] = useState(formatarData(hoje()));
  const [duracao, setDuracao] = useState(0);
  const [duracaoOutra, setDuracaoOutra] = useState("");
  const [estoque, setEstoque] = useState("");
  const [cor, setCor] = useState(coresRemedio[4]);
  const [observacoes, setObservacoes] = useState("");
  const [ativo, setAtivo] = useState(true);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const [preenchido, setPreenchido] = useState(false);

  // Ao editar, preenche o formulário com os dados salvos
  useEffect(() => {
    if (!existente || preenchido) return;
    setNome(existente.nome);
    setDosagem(existente.dosagem);
    setForma(existente.forma);
    setQuantidade(existente.quantidadePorDose || 1);
    setHorario(existente.horarioInicial);
    setIntervalo(existente.intervaloHoras);
    setDataInicio(formatarData(existente.dataInicio));
    const d = existente.duracaoDias ?? 0;
    if (DURACOES.some((o) => o.valor === d)) setDuracao(d);
    else {
      setDuracao(-1);
      setDuracaoOutra(String(d));
    }
    setEstoque(existente.estoque != null ? String(existente.estoque) : "");
    setCor(existente.cor ?? coresRemedio[4]);
    setObservacoes(existente.observacoes ?? "");
    setAtivo(existente.ativo);
    setPreenchido(true);
  }, [existente, preenchido]);

  const sugestoes = buscarMedicamentos(nome);
  const previa = horariosDoRemedio({ horarioInicial: horario, intervaloHoras: intervalo });

  const salvar = async () => {
    const e: Record<string, string> = {};
    if (!nome.trim()) e.nome = "Digite o nome do remédio.";
    const inicio = lerDataBr(dataInicio);
    if (!inicio) e.dataInicio = "Data inválida. Use DD/MM/AAAA.";
    const dias = duracao === -1 ? parseInt(duracaoOutra, 10) : duracao;
    if (duracao === -1 && (!dias || dias < 1 || dias > 365)) e.duracao = "Informe de 1 a 365 dias.";
    const est = estoque.trim() ? parseInt(estoque, 10) : null;
    if (estoque.trim() && (est === null || isNaN(est) || est < 0)) e.estoque = "Informe um número.";
    setErros(e);
    if (Object.keys(e).length) return;

    const dados: Omit<Medicamento, "criadoEm"> = {
      nome: nome.trim(),
      dosagem: dosagem.trim(),
      forma,
      quantidadePorDose: quantidade,
      horarioInicial: horario,
      intervaloHoras: intervalo,
      dataInicio: inicio!,
      duracaoDias: dias > 0 ? dias : null,
      observacoes: observacoes.trim(),
      cor,
      estoque: est,
      ativo,
    };
    setSalvando(true);
    try {
      if (existente) await acoes.atualizar<Medicamento>("medicamentos", existente.id, dados);
      else await acoes.adicionar<Medicamento>("medicamentos", { ...dados, criadoEm: Date.now() });
      avisar(existente ? "Remédio atualizado!" : "Remédio cadastrado!", `Os lembretes serão às ${previa.join(", ")}.`);
      router.back();
    } catch (err) {
      console.error(err);
      avisar("Erro", "Não foi possível salvar o remédio. Verifique sua internet.");
      setSalvando(false);
    }
  };

  const excluir = async () => {
    if (!existente) return;
    if (!(await confirmar("Excluir remédio", `Deseja excluir ${existente.nome}? Os alarmes dele serão cancelados.`, "Excluir"))) return;
    await acoes.remover("medicamentos", existente.id);
    router.back();
  };

  return (
    <Tela>
      <Cabecalho titulo={existente ? "EDITAR REMÉDIO" : "NOVO REMÉDIO"} />
      <View style={ui.conteudo}>
        <Campo
          rotulo="Nome do medicamento"
          placeholder="Ex.: Anlodipino"
          value={nome}
          onChangeText={setNome}
          erro={erros.nome}
          autoCapitalize="words"
        />
        {sugestoes.length > 0 && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: -8, marginBottom: 14 }}>
            {sugestoes.map((s) => (
              <Pressable
                key={s}
                onPress={() => setNome(s)}
                accessibilityRole="button"
                accessibilityLabel={`Usar ${s}`}
                style={{ backgroundColor: cores.azulFundo, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 }}
              >
                <T size={15} color={cores.azul} weight="700">{s}</T>
              </Pressable>
            ))}
          </View>
        )}

        <Campo rotulo="Dosagem" placeholder="Ex.: 5mg" value={dosagem} onChangeText={setDosagem} />

        <Opcoes
          rotulo="Tipo"
          valor={forma}
          aoMudar={setForma}
          opcoes={FORMAS.map((f) => ({ valor: f, texto: f[0].toUpperCase() + f.slice(1) }))}
        />

        <Opcoes
          rotulo="Quantidade por vez"
          valor={quantidade}
          aoMudar={setQuantidade}
          opcoes={[0.5, 1, 2, 3, 4, 5, 10, 20].map((q) => ({ valor: q, texto: q === 0.5 ? "½" : String(q) }))}
        />

        <SeletorHora rotulo="Horário da 1ª dose" valor={horario} aoMudar={setHorario} />

        <Opcoes
          rotulo="Frequência"
          valor={intervalo}
          aoMudar={setIntervalo}
          opcoes={[
            { valor: 24, texto: "1x ao dia" },
            { valor: 12, texto: "12 em 12h" },
            { valor: 8, texto: "8 em 8h" },
            { valor: 6, texto: "6 em 6h" },
            { valor: 4, texto: "4 em 4h" },
          ]}
        />

        <Aviso texto={`Horários: ${previa.join(" • ")} — ${descreverDose({ quantidadePorDose: quantidade, forma, dosagem })}`} />

        <Campo
          rotulo="Começa em"
          placeholder="DD/MM/AAAA"
          keyboardType="number-pad"
          value={dataInicio}
          onChangeText={(t) => setDataInicio(mascaraData(t))}
          erro={erros.dataInicio}
          maxLength={10}
        />

        <Opcoes rotulo="Duração do tratamento" valor={duracao} aoMudar={setDuracao} opcoes={DURACOES} />
        {duracao === -1 && (
          <Campo
            rotulo="Quantos dias?"
            keyboardType="number-pad"
            value={duracaoOutra}
            onChangeText={(t) => setDuracaoOutra(t.replace(/\D/g, ""))}
            erro={erros.duracao}
          />
        )}

        <Campo
          rotulo="Estoque (opcional)"
          placeholder="Quantas unidades você tem em casa"
          keyboardType="number-pad"
          value={estoque}
          onChangeText={(t) => setEstoque(t.replace(/\D/g, ""))}
          erro={erros.estoque}
          dica="O app desconta a cada dose e avisa quando estiver acabando."
        />

        <T size={16} weight="800" style={{ marginBottom: 6 }}>COR PARA IDENTIFICAR</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 18 }} accessibilityRole="radiogroup">
          {coresRemedio.map((c) => (
            <Pressable
              key={c}
              onPress={() => setCor(c)}
              accessibilityRole="radio"
              accessibilityState={{ checked: cor === c }}
              accessibilityLabel={`Cor ${c}`}
              style={{
                width: 50,
                height: 50,
                borderRadius: 25,
                backgroundColor: c,
                borderWidth: cor === c ? 4 : 0,
                borderColor: cores.texto,
              }}
            />
          ))}
        </View>

        <Campo
          rotulo="Observações"
          placeholder="Ex.: tomar em jejum, junto com comida..."
          value={observacoes}
          onChangeText={setObservacoes}
          multiline
        />

        {existente && (
          <Opcoes
            rotulo="Situação"
            valor={ativo ? "s" : "n"}
            aoMudar={(v) => setAtivo(v === "s")}
            opcoes={[
              { valor: "s", texto: "Ativo (com alarme)" },
              { valor: "n", texto: "Pausado" },
            ]}
          />
        )}

        <Botao titulo={existente ? "SALVAR ALTERAÇÕES" : "CADASTRAR REMÉDIO"} icone="content-save" onPress={salvar} carregando={salvando} />
        {existente && (
          <Botao titulo="EXCLUIR REMÉDIO" variante="contorno" icone="trash-can-outline" onPress={excluir} estilo={{ marginTop: 14 }} />
        )}
      </View>
    </Tela>
  );
}
