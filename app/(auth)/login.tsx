// RF002 – Realizar login
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { T } from "@/src/components/T";
import { Aviso, Botao, Campo, Tela, avisar, estilos } from "@/src/components/ui";
import { useAuth } from "@/src/context/AuthContext";
import { backend, mensagemErro } from "@/src/services/backend";
import { cores } from "@/src/theme";

export default function Login() {
  const { modoDemo } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const entrar = async () => {
    setErro("");
    if (!email.trim() || !senha) return setErro("Preencha o e-mail e a senha.");
    setEnviando(true);
    try {
      await backend().entrar(email, senha);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setEnviando(false);
    }
  };

  const recuperar = async () => {
    if (!email.trim()) return setErro("Digite seu e-mail acima para receber o link de nova senha.");
    try {
      await backend().recuperarSenha(email);
      avisar("E-mail enviado", "Abra seu e-mail e siga as instruções para criar uma nova senha.");
    } catch (e) {
      setErro(mensagemErro(e));
    }
  };

  return (
    <Tela fundo={cores.cabecalho}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[estilos.conteudo, { paddingTop: 30 }]}>
          <View style={{ alignItems: "center", marginBottom: 24 }}>
            <Image
              source={require("@/assets/images/logo/logo_app.png")}
              style={{ width: 120, height: 120, borderRadius: 28 }}
              accessibilityLabel="Logo do Tá na Hora!"
            />
            <T size={32} weight="900" style={{ marginTop: 12 }}>
              Tá na Hora!
            </T>
            <T size={18} color={cores.textoSecundario} align="center">
              Sua dose diária de cuidado.
            </T>
          </View>

          {modoDemo && (
            <Aviso texto="Modo demonstração: os dados ficam salvos só neste aparelho. Configure o Firebase para usar a nuvem." />
          )}

          <Campo
            rotulo="E-mail"
            value={email}
            onChangeText={setEmail}
            placeholder="seuemail@exemplo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
          />
          <Campo
            rotulo="Senha"
            value={senha}
            onChangeText={setSenha}
            placeholder="Sua senha"
            secureTextEntry={!verSenha}
            autoComplete="password"
            textContentType="password"
            onSubmitEditing={entrar}
          />
          <Botao
            titulo={verSenha ? "Esconder senha" : "Mostrar senha"}
            variante="contorno"
            icone={verSenha ? "eye-off" : "eye"}
            onPress={() => setVerSenha(!verSenha)}
            estilo={{ minHeight: 48, marginBottom: 16 }}
          />

          {!!erro && <Aviso tipo="alerta" texto={erro} />}

          <Botao titulo="ENTRAR" icone="login" onPress={entrar} carregando={enviando} />

          <Botao titulo="Esqueci minha senha" variante="contorno" onPress={recuperar} estilo={{ marginTop: 14 }} />

          <View style={{ marginTop: 28, alignItems: "center", gap: 10 }}>
            <T size={18}>Ainda não tem conta?</T>
            <Botao
              titulo="CRIAR MINHA CONTA"
              variante="secundario"
              icone="account-plus"
              onPress={() => router.push("/cadastro")}
              estilo={{ alignSelf: "stretch", backgroundColor: "white" }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Tela>
  );
}
