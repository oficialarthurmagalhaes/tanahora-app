// Histórico de ingestão e relatório em PDF (item do backlog: "Exportação de
// relatórios em PDF para verificar se o usuário está administrando
// corretamente a medicação").
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import React, { useMemo, useState } from "react";
import { Platform, View } from "react-native";
import { T } from "@/src/components/T";
import { Botao, Cabecalho, Carregando, Cartao, Opcoes, Tela, Vazio, avisar, estilos as ui } from "@/src/components/ui";
import { useAuth } from "@/src/context/AuthContext";
import { useColecao } from "@/src/hooks/useColecao";
import { cores } from "@/src/theme";
import type { Ingestao, Medicamento } from "@/src/types";
import { formatarData, hoje, horaAtual, somarDias } from "@/src/utils/datas";
import { Dose, dosesDoDia } from "@/src/utils/doses";

type Situacao = "tomado" | "pulado" | "esquecido";

export default function Historico() {
  const { perfil } = useAuth();
  const [dias, setDias] = useState(7);
  const dia = hoje();
  const inicio = somarDias(dia, -(dias - 1));
  const { itens: meds, carregando } = useColecao<Medicamento>("medicamentos");
  const { itens: ingestoes } = useColecao<Ingestao>("ingestoes", [{ campo: "data", op: ">=", valor: somarDias(dia, -29) }]);
  const [gerando, setGerando] = useState(false);

  const { porDia, totais, porRemedio } = useMemo(() => {
    const agora = Date.now();
    const porDia: { data: string; doses: (Dose & { situacao: Situacao })[] }[] = [];
    const totais = { tomado: 0, pulado: 0, esquecido: 0 };
    const porRemedio = new Map<string, { nome: string; tomado: number; total: number }>();
    for (let i = 0; i < dias; i++) {
      const d = somarDias(dia, -i);
      const doses = dosesDoDia(meds, d, ingestoes)
        .filter((x) => x.ingestao || x.quando.getTime() < agora - 30 * 60000) // só doses que já passaram
        .map((x) => ({ ...x, situacao: (x.ingestao?.status ?? "esquecido") as Situacao }));
      doses.forEach((x) => {
        totais[x.situacao]++;
        const r = porRemedio.get(x.med.id) ?? { nome: x.med.nome, tomado: 0, total: 0 };
        r.total++;
        if (x.situacao === "tomado") r.tomado++;
        porRemedio.set(x.med.id, r);
      });
      if (doses.length) porDia.push({ data: d, doses });
    }
    return { porDia, totais, porRemedio: [...porRemedio.values()] };
  }, [meds, ingestoes, dias, dia]);

  const total = totais.tomado + totais.pulado + totais.esquecido;
  const adesao = total ? Math.round((totais.tomado / total) * 100) : 0;
  const corAdesao = adesao >= 80 ? cores.sucesso : adesao >= 50 ? cores.aviso : cores.sos;

  const gerarPdf = async () => {
    setGerando(true);
    try {
      const linhas = porDia
        .flatMap((d) =>
          d.doses.map(
            (x) =>
              `<tr><td>${formatarData(d.data)}</td><td>${x.horario}</td><td>${esc(x.med.nome)}</td><td>${esc(x.med.dosagem)}</td>` +
              `<td class="${x.situacao}">${x.situacao === "tomado" ? `Tomado (${horaAtual(new Date(x.ingestao!.registradoEm))})` : x.situacao === "pulado" ? "Pulado" : "Não registrado"}</td></tr>`,
          ),
        )
        .join("");
      const remedios = porRemedio
        .map((r) => `<tr><td>${esc(r.nome)}</td><td>${r.tomado} de ${r.total}</td><td>${r.total ? Math.round((r.tomado / r.total) * 100) : 0}%</td></tr>`)
        .join("");
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
        body{font-family:Helvetica,Arial,sans-serif;color:#222;padding:24px}
        h1{color:#D81B60;margin:0}h2{margin-top:28px;border-bottom:2px solid #FFD180;padding-bottom:4px}
        table{width:100%;border-collapse:collapse;font-size:13px}td,th{border:1px solid #ddd;padding:6px;text-align:left}
        th{background:#FFECC7}.tomado{color:#2E7D32;font-weight:bold}.pulado{color:#B26A00}.esquecido{color:#C62828;font-weight:bold}
        .resumo{display:flex;gap:16px}.caixa{flex:1;border:1px solid #ddd;border-radius:8px;padding:10px;text-align:center}
        .n{font-size:26px;font-weight:bold}small{color:#666}</style></head><body>
        <h1>Tá na Hora! – Relatório de medicação</h1>
        <p><b>Paciente:</b> ${esc(perfil?.nome ?? "")}<br><b>Período:</b> ${formatarData(inicio)} a ${formatarData(dia)}<br>
        <small>Gerado em ${formatarData(dia)} às ${horaAtual()}</small></p>
        <div class="resumo"><div class="caixa"><div class="n">${adesao}%</div>Adesão</div>
        <div class="caixa"><div class="n">${totais.tomado}</div>Doses tomadas</div>
        <div class="caixa"><div class="n">${totais.pulado}</div>Puladas</div>
        <div class="caixa"><div class="n">${totais.esquecido}</div>Não registradas</div></div>
        <h2>Por remédio</h2><table><tr><th>Remédio</th><th>Tomadas</th><th>Adesão</th></tr>${remedios}</table>
        <h2>Todas as doses</h2><table><tr><th>Data</th><th>Horário</th><th>Remédio</th><th>Dosagem</th><th>Situação</th></tr>${linhas}</table>
        <p><small>Relatório gerado pelo aplicativo Tá na Hora! (tanahora.online). As informações são registradas pelo próprio paciente/cuidador.</small></p>
        </body></html>`;
      if (Platform.OS === "web") {
        await Print.printAsync({ html });
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: "Compartilhar relatório" });
        } else avisar("PDF gerado", uri);
      }
    } catch (e) {
      console.error(e);
      avisar("Erro", "Não foi possível gerar o PDF.");
    } finally {
      setGerando(false);
    }
  };

  return (
    <Tela>
      <Cabecalho titulo="HISTÓRICO" />
      <View style={ui.conteudo}>
        <Opcoes
          valor={dias}
          aoMudar={setDias}
          opcoes={[
            { valor: 7, texto: "Últimos 7 dias" },
            { valor: 30, texto: "Últimos 30 dias" },
          ]}
        />
        {carregando ? (
          <Carregando />
        ) : total === 0 ? (
          <Vazio icone="chart-box-outline" texto="Ainda não há doses registradas neste período." />
        ) : (
          <>
            <Cartao estilo={{ alignItems: "center" }}>
              <T size={16} weight="800" color={cores.textoSecundario}>ADESÃO AO TRATAMENTO</T>
              <T size={56} weight="900" color={corAdesao}>{adesao}%</T>
              <View style={{ width: "100%", height: 16, borderRadius: 8, backgroundColor: "#ECEFF1", overflow: "hidden" }}>
                <View style={{ width: `${adesao}%`, height: "100%", backgroundColor: corAdesao }} />
              </View>
              <View style={[ui.linha, { marginTop: 14, justifyContent: "space-around", width: "100%" }]}>
                <Numero n={totais.tomado} rotulo="Tomadas" cor={cores.sucesso} />
                <Numero n={totais.pulado} rotulo="Puladas" cor={cores.aviso} />
                <Numero n={totais.esquecido} rotulo="Esquecidas" cor={cores.sos} />
              </View>
            </Cartao>

            <Botao titulo="GERAR RELATÓRIO EM PDF" icone="file-pdf-box" onPress={gerarPdf} carregando={gerando} estilo={{ marginBottom: 16 }} />
            <T size={14} color={cores.textoSuave} style={{ marginTop: -8, marginBottom: 16 }}>
              Leve o relatório na próxima consulta ou envie para o médico/cuidador.
            </T>

            {porDia.map((d) => (
              <Cartao key={d.data}>
                <T size={18} weight="900" style={{ marginBottom: 6 }}>{d.data === dia ? "Hoje" : formatarData(d.data)}</T>
                {d.doses.map((x) => (
                  <View key={x.med.id + x.horario} style={[ui.linha, { paddingVertical: 4 }]}>
                    <MaterialCommunityIcons
                      name={x.situacao === "tomado" ? "check-circle" : x.situacao === "pulado" ? "minus-circle" : "close-circle"}
                      size={24}
                      color={x.situacao === "tomado" ? cores.sucesso : x.situacao === "pulado" ? cores.aviso : cores.sos}
                    />
                    <T size={16} style={{ flex: 1 }}>
                      {x.horario} – {x.med.nome}
                    </T>
                    <T size={14} color={cores.textoSecundario}>
                      {x.situacao === "tomado" ? `às ${horaAtual(new Date(x.ingestao!.registradoEm))}` : x.situacao === "pulado" ? "pulado" : "esquecido"}
                    </T>
                  </View>
                ))}
              </Cartao>
            ))}
          </>
        )}
      </View>
    </Tela>
  );
}

function Numero({ n, rotulo, cor }: { n: number; rotulo: string; cor: string }) {
  return (
    <View style={{ alignItems: "center" }}>
      <T size={28} weight="900" color={cor}>{n}</T>
      <T size={14} weight="700">{rotulo}</T>
    </View>
  );
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}
