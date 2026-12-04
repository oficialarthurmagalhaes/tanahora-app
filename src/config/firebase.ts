// Configuração do Firebase lida de variáveis de ambiente.
// Copie .env.example para .env.local e preencha com os dados do seu projeto
// (Console do Firebase > Configurações do projeto > Seus apps).
// O .env.local está no .gitignore, então suas chaves não vão para o GitHub.
import { getApps, initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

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
  console.warn(
    "Firebase não configurado: copie .env.example para .env.local e preencha as chaves."
  );
}

const app = getApps()[0] ?? initializeApp(firebaseConfig);
export const db = getFirestore(app);
