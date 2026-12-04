// O plugin import/namespace não enxerga os enums reexportados pelo expo-notifications (o tsc enxerga).
/* eslint-disable import/namespace */
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { Medicamento } from "../types/medicamento";
import { formatarHorario, horariosDoDia } from "../utils/doses";

const CANAL_ALARMES = "alarmes-remedios";
const suportado = Platform.OS !== "web";

/** Mostra o alarme com som e banner mesmo com o app aberto. Chamar uma vez ao iniciar o app. */
export function configurarNotificacoes(): void {
  if (!suportado) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === "android") {
    Notifications.setNotificationChannelAsync(CANAL_ALARMES, {
      name: "Alarmes de remédios",
      importance: Notifications.AndroidImportance.MAX,
      sound: "default",
      vibrationPattern: [0, 500, 500, 500],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: true,
    }).catch((e) => console.warn("Não foi possível criar o canal de alarmes:", e));
  }
}

/** Pede permissão para mostrar notificações. Retorna true se foi concedida. */
export async function pedirPermissaoNotificacoes(): Promise<boolean> {
  if (!suportado) return false;
  const atual = await Notifications.getPermissionsAsync();
  if (atual.granted) return true;
  if (!atual.canAskAgain) return false;
  const pedido = await Notifications.requestPermissionsAsync();
  return pedido.granted;
}

function conteudoDoAlarme(med: Medicamento): Notifications.NotificationContentInput {
  return {
    title: "Tá na hora do remédio! 💊",
    body: `${med.nome} — ${med.dosagem}`,
    sound: "default",
    priority: Notifications.AndroidNotificationPriority.MAX,
    data: { medicamentoId: med.id, url: `/alarme-remedio?id=${med.id}` },
  };
}

/** Agenda um alarme diário para cada dose do medicamento. */
export async function agendarAlarmesDoMedicamento(med: Medicamento): Promise<number> {
  if (!suportado) return 0;
  const horarios = horariosDoDia(med.horario, med.intervaloHoras);
  for (const h of horarios) {
    await Notifications.scheduleNotificationAsync({
      identifier: `remedio-${med.id}-${formatarHorario(h).replace(":", "")}`,
      content: conteudoDoAlarme(med),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: h.hora,
        minute: h.minuto,
        channelId: CANAL_ALARMES,
      },
    });
  }
  return horarios.length;
}

/**
 * Deixa os alarmes agendados no aparelho iguais à lista de medicamentos:
 * cancela os alarmes de remédios e agenda de novo os de cada medicamento.
 */
export async function sincronizarAlarmes(meds: Medicamento[]): Promise<void> {
  if (!suportado) return;
  const permissao = await Notifications.getPermissionsAsync();
  if (!permissao.granted) return;
  const agendadas = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    agendadas
      .filter((n) => n.identifier.startsWith("remedio-"))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
  );
  for (const med of meds) {
    await agendarAlarmesDoMedicamento(med);
  }
}

/** Dispara um alarme de teste daqui a alguns segundos. */
export async function testarAlarme(med: Medicamento, segundos = 5): Promise<boolean> {
  if (!(await pedirPermissaoNotificacoes())) return false;
  await Notifications.scheduleNotificationAsync({
    content: conteudoDoAlarme(med),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: segundos,
      channelId: CANAL_ALARMES,
    },
  });
  return true;
}

/** Retorna a rota a abrir quando o usuário toca num alarme. */
export function rotaDaNotificacao(resposta: Notifications.NotificationResponse | null | undefined): string | null {
  const url = resposta?.notification.request.content.data?.url;
  return typeof url === "string" ? url : null;
}
