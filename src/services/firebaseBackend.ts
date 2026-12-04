// Implementação da camada de dados usando Firebase Authentication + Firestore.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp, getApps } from "firebase/app";
import * as FirebaseAuth from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type QueryConstraint,
} from "firebase/firestore";
import { Platform } from "react-native";
import { firebaseConfig } from "../config/firebase";
import type { Perfil } from "../types";
import { Backend, limpar, perfilPadrao } from "./backend";

export function criarBackendFirebase(): Backend {
  const app = getApps()[0] ?? initializeApp(firebaseConfig);

  // No celular a sessão é guardada no AsyncStorage para o usuário
  // continuar logado ao reabrir o app. getReactNativePersistence só existe
  // no pacote para React Native, por isso o acesso "any".
  let auth: FirebaseAuth.Auth;
  if (Platform.OS === "web") {
    auth = FirebaseAuth.getAuth(app);
  } else {
    try {
      const persistencia = (FirebaseAuth as any).getReactNativePersistence(AsyncStorage);
      auth = FirebaseAuth.initializeAuth(app, { persistence: persistencia });
    } catch {
      auth = FirebaseAuth.getAuth(app);
    }
  }
  const db = getFirestore(app);

  return {
    modo: "firebase",

    observarAutenticacao(cb) {
      return FirebaseAuth.onAuthStateChanged(auth, (u) =>
        cb(u ? { uid: u.uid, email: u.email ?? "" } : null),
      );
    },

    async cadastrar(nome, email, senha) {
      const cred = await FirebaseAuth.createUserWithEmailAndPassword(auth, email.trim(), senha);
      await FirebaseAuth.updateProfile(cred.user, { displayName: nome });
      await setDoc(doc(db, "users", cred.user.uid), perfilPadrao(nome, email.trim()));
    },

    async entrar(email, senha) {
      await FirebaseAuth.signInWithEmailAndPassword(auth, email.trim(), senha);
    },

    async sair() {
      await FirebaseAuth.signOut(auth);
    },

    async recuperarSenha(email) {
      await FirebaseAuth.sendPasswordResetEmail(auth, email.trim());
    },

    observarPerfil(uid, cb) {
      return onSnapshot(
        doc(db, "users", uid),
        (snap) => cb(snap.exists() ? (snap.data() as Perfil) : null),
        () => cb(null),
      );
    },

    async atualizarPerfil(uid, dados) {
      await setDoc(doc(db, "users", uid), limpar(dados), { merge: true });
    },

    observar(uid, colecao, filtros, cb, erro) {
      const restricoes: QueryConstraint[] = filtros.map((f) => where(f.campo, f.op, f.valor));
      const q = query(collection(db, "users", uid, colecao), ...restricoes);
      return onSnapshot(
        q,
        (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))),
        (e) => {
          console.error(`Erro ao ler ${colecao}:`, e);
          erro?.(e);
        },
      );
    },

    async adicionar(uid, colecao, dados) {
      const ref = await addDoc(collection(db, "users", uid, colecao), limpar(dados));
      return ref.id;
    },

    async atualizar(uid, colecao, id, dados) {
      await updateDoc(doc(db, "users", uid, colecao, id), limpar(dados) as any);
    },

    async remover(uid, colecao, id) {
      await deleteDoc(doc(db, "users", uid, colecao, id));
    },
  };
}
