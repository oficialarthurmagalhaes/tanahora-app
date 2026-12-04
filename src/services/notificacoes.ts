// Lembretes locais (RF007 – Tocar alarme). Os alarmes ficam agendados no
// próprio aparelho, então tocam mesmo sem internet e com o app fechado.
// Na web não há notificações agendadas: o app verifica o horário enquanto
// está aberto (veja useVigiaDoses).
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { ComId, Consulta, Medicamento } from "../types";
import { deIso, hoje, somarDias } from "../utils/datas";
import { ativoNaData, descreverDose, horariosDoRemedio } from "../utils/doses";

export const suportaNotificacoes = Platform.OS !== "web";
const CANAL_REMEDIOS = "remedios";
const CANAL_GERAL = "geral";
const LIMITE = 60; // o iOS aceita no máximo 64 notificações agendadas

export type DadosNotificacao =
  | { tipo: "dose"; medicamentoId: string; horario: string; data?: string }
  | { tipo: "consulta"; id: string }
  | { tipo: "agua" };

export async function configurarNotificacoes(): Promise<boolean> {
  if (!suportaNotificacoes) return false;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CANAL_REMEDIOS, {
      name: "Horário dos remédios",
      importance: Notifications.AndroidImportance.MAX,
      sound: "default",
      vibrationPattern: [0, 600, 300, 600, 300, 600],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: true,
    });
    await Notifications.setNotificationChannelAsync(CANAL_GERAL, {
      name: "Consultas e água",
      importance: Notifications.AndroidImportance.HIGH,
      sound: "default",
    });
  }
  const atual = await Notifications.getPermissionsAsync();
  if (atual.granted) return true;
  const pedido = await Notifications.requestPermissionsAsync();
  return pedido.granted;
}

function conteudoDose(med: ComId<Medicamento>, horario: string, data?: string): Notifications.NotificationContentInput {
  const dados: DadosNotificacao = { tipo: "dose", medicamentoId: med.id, horario, data };
  return {
    title: `⏰ Tá na hora! ${med.nome}`,
    body: `Tomar ${descreverDose(med)} (${horario}). Toque para confirmar.`,
    data: dados as unknown as Record<string, unknown>,
    sound: "default",
    priority: Notifications.AndroidNotificationPriority.MAX,
  };
}

export async function sincronizarLembretes(opcoes: {
  medicamentos: ComId<Medicamento>[];
  consultas: ComId<Consulta>[];
  lembreteAgua: boolean;
}) {
  if (!suportaNotificacoes) return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;

  await Notifications.cancelAllScheduledNotificationsAsync();
  const agendar: Notifications.NotificationRequestInput[] = [];
  const agora = Date.now();
  const dia = hoje();

  for (const med of opcoes.medicamentos.filter((m) => m.ativo)) {
    const horarios = horariosDoRemedio(med);
    const continuoJaIniciado = !med.duracaoDias && ativoNaData(med, dia);
    if (continuoJaIniciado) {
      // Uso contínuo: um alarme diário fixo para cada horário
      horarios.forEach((h) => {
        const [hour, minute] = h.split(":").map(Number);
        agendar.push({
          content: conteudoDose(med, h),
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CANAL_REMEDIOS },
        });
      });
    } else {
      // Tratamento com data de início/fim: agenda os próximos 7 dias
      // (reagendado sempre que o app é aberto)
      for (let i = 0; i < 7; i++) {
        const d = somarDias(dia, i);
        if (!ativoNaData(med, d)) continue;
        horarios.forEach((h) => {
          const quando = deIso(d, h);
          if (quando.getTime() <= agora) return;
          agendar.push({
            content: conteudoDose(med, h, d),
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: quando, channelId: CANAL_REMEDIOS },
          });
        });
      }
    }
  }

  // Consultas: aviso no dia anterior (18h) e 2 horas antes
  for (const c of opcoes.consultas) {
    const quando = deIso(c.data, c.hora);
    const avisos = [
      { em: deIso(somarDias(c.data, -1), "18:00"), texto: `Amanhã às ${c.hora}` },
      { em: new Date(quando.getTime() - 2 * 3600000), texto: `Hoje às ${c.hora}` },
    ];
    avisos.forEach((a) => {
      if (a.em.getTime() <= agora) return;
      agendar.push({
        content: {
          title: `📅 Consulta: ${c.titulo}`,
          body: `${a.texto}${c.local ? ` – ${c.local}` : ""}`,
          data: { tipo: "consulta", id: c.id },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: a.em, channelId: CANAL_GERAL },
      });
    });
  }

  // Lembrete de água: a cada 2 horas, das 8h às 20h
  if (opcoes.lembreteAgua) {
    [8, 10, 12, 14, 16, 18, 20].forEach((hour) =>
      agendar.push({
        content: { title: "💧 Hora de beber água!", body: "Um copo agora ajuda a bater sua meta.", data: { tipo: "agua" } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: CANAL_GERAL },
      }),
    );
  }

  for (const req of agendar.slice(0, LIMITE)) {
    try {
      await Notifications.scheduleNotificationAsync(req);
    } catch (e) {
      console.warn("Não foi possível agendar lembrete", e);
    }
  }
}

/** "Lembrar de novo em X minutos" na tela de alarme */
export async function adiarDose(med: ComId<Medicamento>, horario: string, data: string, minutos = 10) {
  if (!suportaNotificacoes) return;
  await Notifications.scheduleNotificationAsync({
    content: conteudoDose(med, horario, data),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: minutos * 60,
      channelId: CANAL_REMEDIOS,
    },
  });
}
