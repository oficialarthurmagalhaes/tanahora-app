// Layout raiz: provedores globais e proteção das telas por login
// (RF001/RF002: telas internas só abrem com usuário autenticado).
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/src/context/AuthContext";
import { ConfiguracoesProvider } from "@/src/context/ConfiguracoesContext";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Navegacao() {
  const { usuario, carregando } = useAuth();

  useEffect(() => {
    if (!carregando) SplashScreen.hideAsync().catch(() => {});
  }, [carregando]);

  if (carregando) return null;

  return (
    <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
      <Stack.Protected guard={!!usuario}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!usuario}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ConfiguracoesProvider>
          <AuthProvider>
            <Navegacao />
          </AuthProvider>
        </ConfiguracoesProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
