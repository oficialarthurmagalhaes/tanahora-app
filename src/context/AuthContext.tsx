// Guarda o usuário logado e o perfil dele, disponíveis para todas as telas.
import React, { createContext, useContext, useEffect, useState } from "react";
import { backend, type Usuario } from "../services/backend";
import type { Perfil } from "../types";

interface AuthValor {
  usuario: Usuario | null;
  perfil: Perfil | null;
  carregando: boolean;
  modoDemo: boolean;
}

const AuthContext = createContext<AuthValor>({
  usuario: null,
  perfil: null,
  carregando: true,
  modoDemo: false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(
    () =>
      backend().observarAutenticacao((u) => {
        setUsuario(u);
        if (!u) setPerfil(null);
        setCarregando(false);
      }),
    [],
  );

  useEffect(() => {
    if (!usuario) return;
    return backend().observarPerfil(usuario.uid, setPerfil);
  }, [usuario]);

  return (
    <AuthContext.Provider value={{ usuario, perfil, carregando, modoDemo: backend().modo === "local" }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

/** uid do usuário logado (as telas internas só abrem com alguém logado) */
export function useUid(): string {
  return useAuth().usuario?.uid ?? "";
}
