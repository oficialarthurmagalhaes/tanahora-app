import * as Notifications from "expo-notifications";
import { Stack, useRouter } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

import { ouvirMedicamentos } from "@/src/services/medicamentos";
import { configurarNotificacoes, rotaDaNotificacao, sincronizarAlarmes } from "@/src/services/notificacoes";

configurarNotificacoes();

export default function RootLayout() {
  const router = useRouter();

  // Ao tocar num alarme, abre a tela do alarme daquele remédio.
  useEffect(() => {
    if (Platform.OS === "web") return;
    const abrir = (resposta: Notifications.NotificationResponse | null) => {
      const rota = rotaDaNotificacao(resposta);
      if (rota) {
        Notifications.clearLastNotificationResponse();
        router.push(rota as any);
      }
    };
    abrir(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(abrir);
    return () => sub.remove();
  }, [router]);

  // Mantém os alarmes do aparelho iguais à lista de remédios.
  useEffect(() => {
    return ouvirMedicamentos((lista) => {
      sincronizarAlarmes(lista).catch((e) => console.warn("Erro ao agendar alarmes:", e));
    });
  }, []);

  return <Stack screenOptions={{ headerShown: false }} />;
}
