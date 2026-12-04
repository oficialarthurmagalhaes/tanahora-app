// Configuração do Firebase lida de variáveis de ambiente.
// Copie .env.example para .env.local e preencha com os dados do seu projeto
// (Console do Firebase > Configurações do projeto > Seus apps).
// O .env.local está no .gitignore, então suas chaves não vão para o GitHub.
import { getApps, initializeApp } from "firebase/app";
import {
  type Auth,
  getAuth,
  inMemoryPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInAnonymously,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { Platform } from "react-native";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigurado = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

if (!firebaseConfigurado) {
  console.warn("Firebase não configurado: copie .env.example para .env.local e preencha as chaves.");
}

const jaIniciado = getApps().length > 0;
const app = getApps()[0] ?? initializeApp(firebaseConfig);
export const db = getFirestore(app);

// No celular a sessão fica só na memória (o login anônimo é refeito a cada abertura do app).
// Sem as chaves no .env.local o Auth lança erro ao iniciar, então só criamos com o Firebase configurado.
export const auth: Auth | null = !firebaseConfigurado
  ? null
  : Platform.OS === "web" || jaIniciado
    ? getAuth(app)
    : initializeAuth(app, { persistence: inMemoryPersistence });

/**
 * As regras do Firestore só liberam acesso para quem está logado.
 * Enquanto o app não tem tela de login, entramos de forma anônima.
 * No console do Firebase: Authentication > Método de login > Anônimo > Ativar.
 */
export const authPronta: Promise<void> = new Promise((resolve, reject) => {
  if (!auth) {
    reject(new Error("Firebase não configurado (.env.local)."));
    return;
  }
  const parar = onAuthStateChanged(auth, (usuario) => {
    if (usuario) {
      parar();
      resolve();
    }
  });
  signInAnonymously(auth).catch((erro) => {
    parar();
    console.error(
      "Não foi possível entrar no Firebase. Ative o login anônimo em Authentication > Método de login.",
      erro,
    );
    reject(erro);
  });
});
authPronta.catch(() => {});

/** Roda `iniciar` (que liga um listener do Firestore) só depois do login. Retorna a função para desligar. */
export function aposLogin(iniciar: () => () => void, aoFalhar?: (erro: Error) => void): () => void {
  let cancelado = false;
  let parar: (() => void) | undefined;
  authPronta.then(
    () => {
      if (!cancelado) parar = iniciar();
    },
    (erro) => aoFalhar?.(erro),
  );
  return () => {
    cancelado = true;
    parar?.();
  };
}
