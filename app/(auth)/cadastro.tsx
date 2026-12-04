// RF001 – Realizar cadastro de usuário
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { T } from "@/src/components/T";
import { Aviso, Botao, Cabecalho, Campo, Tela, estilos } from "@/src/components/ui";
import { backend, mensagemErro } from "@/src/services/backend";
import { cores } from "@/src/theme";

export default function Cadastro() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const cadastrar = async () => {
    setErro("");
    if (nome.trim().length < 2) return setErro("Digite seu nome.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErro("Digite um e-mail válido.");
    if (senha.length < 6) return setErro("A senha precisa ter pelo menos 6 caracteres.");
    if (senha !== confirmacao) return setErro("As senhas não são iguais.");
    setEnviando(true);
    try {
      await backend().cadastrar(nome.trim(), email, senha);
      // Ao cadastrar, o usuário já fica logado e vai para a tela inicial
    } catch (e) {
      setErro(mensagemErro(e));
      setEnviando(false);
    }
  };

  return (
    <Tela>
      <Cabecalho titulo="CRIAR CONTA" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={estilos.conteudo}>
          <T size={18} color={cores.textoSecundario} style={{ marginBottom: 20 }}>
            Preencha seus dados. Leva menos de um minuto!
          </T>
          <Campo rotulo="Seu nome" value={nome} onChangeText={setNome} placeholder="Ex.: Eva Maria" autoComplete="name" />
          <Campo
            rotulo="E-mail"
            value={email}
            onChangeText={setEmail}
            placeholder="seuemail@exemplo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <Campo
            rotulo="Senha"
            value={senha}
            onChangeText={setSenha}
            secureTextEntry
            placeholder="Mínimo de 6 caracteres"
            autoComplete="new-password"
          />
          <Campo
            rotulo="Repita a senha"
            value={confirmacao}
            onChangeText={setConfirmacao}
            secureTextEntry
            placeholder="Digite a senha de novo"
            onSubmitEditing={cadastrar}
          />
          {!!erro && <Aviso tipo="alerta" texto={erro} />}
          <Botao titulo="CRIAR CONTA" icone="check" onPress={cadastrar} carregando={enviando} />
        </View>
      </KeyboardAvoidingView>
    </Tela>
  );
}
