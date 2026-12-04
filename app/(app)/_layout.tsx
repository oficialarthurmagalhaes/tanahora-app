// Layout das telas internas. Aqui ficam os "vigias" que rodam com o app
// aberto: reagendar os alarmes quando os dados mudam e abrir a tela de
// alarme quando o usuário toca numa notificação de remédio.
import * as Notifications from "expo-notifications";
import { Stack, useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import { useAuth } from "@/src/context/AuthContext";
import { useColecao } from "@/src/hooks/useColecao";
import {
  configurarNotificacoes,
  sincronizarLembretes,
  suportaNotificacoes,
  type DadosNotificacao,
} from "@/src/services/notificacoes";
import type { Consulta, Ingestao, Medicamento } from "@/src/types";
import { horaAtual, hoje } from "@/src/utils/datas";
import { dosesDoDia } from "@/src/utils/doses";

export default function AppLayout() {
  const router = useRouter();
  const { perfil } = useAuth();
  const { itens: medicamentos, carregando: c1 } = useColecao<Medicamento>("medicamentos");
  const { itens: consultas, carregando: c2 } = useColecao<Consulta>("consultas", [
    { campo: "data", op: ">=", valor: hoje() },
  ]);
  const { itens: ingestoesHoje } = useColecao<Ingestao>("ingestoes", [{ campo: "data", op: "==", valor: hoje() }]);
  const permitido = useRef<boolean | null>(null);

  // 1) Permissão de notificações + abrir alarme ao tocar na notificação
  useEffect(() => {
    if (!suportaNotificacoes) return;
    configurarNotificacoes().then((ok) => (permitido.current = ok));

    const abrir = (dados?: DadosNotificacao) => {
      if (!dados) return;
      if (dados.tipo === "dose")
        router.push({ pathname: "/alarme", params: { med: dados.medicamentoId, h: dados.horario, d: dados.data ?? "", tocar: "1" } });
      if (dados.tipo === "consulta") router.push("/calendario");
      if (dados.tipo === "agua") router.push("/agua");
    };
    Notifications.getLastNotificationResponseAsync().then((r) => {
      if (r) {
        abrir(r.notification.request.content.data as unknown as DadosNotificacao);
        Notifications.clearLastNotificationResponseAsync?.().catch(() => {});
      }
    });
    const toque = Notifications.addNotificationResponseReceivedListener((r) =>
      abrir(r.notification.request.content.data as unknown as DadosNotificacao),
    );
    // Se o app estiver aberto quando o remédio "tocar", abre direto o alarme
    const recebida = Notifications.addNotificationReceivedListener((n) => {
      const dados = n.request.content.data as unknown as DadosNotificacao;
      if (dados?.tipo === "dose") abrir(dados);
    });
    return () => {
      toque.remove();
      recebida.remove();
    };
  }, [router]);

  // 2) Reagenda os alarmes sempre que remédios, consultas ou preferências mudam
  useEffect(() => {
    if (!suportaNotificacoes || c1 || c2) return;
    const t = setTimeout(() => {
      sincronizarLembretes({ medicamentos, consultas, lembreteAgua: !!perfil?.lembreteAgua }).catch((e) =>
        console.warn("Falha ao agendar lembretes", e),
      );
    }, 800);
    return () => clearTimeout(t);
  }, [medicamentos, consultas, perfil?.lembreteAgua, c1, c2]);

  // 3) Na web (sem notificações agendadas) verifica o horário a cada 20s
  const exibidas = useRef(new Set<string>());
  useEffect(() => {
    if (suportaNotificacoes) return;
    const verificar = () => {
      const agora = horaAtual();
      const dose = dosesDoDia(medicamentos, hoje(), ingestoesHoje).find((d) => !d.ingestao && d.horario === agora);
      if (!dose) return;
      const chave = `${dose.med.id}|${dose.data}|${dose.horario}`;
      if (exibidas.current.has(chave)) return;
      exibidas.current.add(chave);
      router.push({ pathname: "/alarme", params: { med: dose.med.id, h: dose.horario, d: dose.data, tocar: "1" } });
    };
    verificar();
    const i = setInterval(verificar, 20000);
    return () => clearInterval(i);
  }, [medicamentos, ingestoesHoje, router]);

  return <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }} />;
}
