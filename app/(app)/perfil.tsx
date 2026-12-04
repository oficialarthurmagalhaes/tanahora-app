// Perfil e configurações: dados do usuário, acessibilidade e RF003 – Logout
import Constants from "expo-constants";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { T } from "@/src/components/T";
import { Aviso, Botao, Cabecalho, Campo, Cartao, Opcoes, Tela, avisar, confirmar, estilos as ui } from "@/src/components/ui";
import { useAuth } from "@/src/context/AuthContext";
import { useConfiguracoes, type TamanhoFonte } from "@/src/context/ConfiguracoesContext";
import { useAcoes } from "@/src/hooks/useColecao";
import { backend } from "@/src/services/backend";
import { suportaNotificacoes } from "@/src/services/notificacoes";
import { cores } from "@/src/theme";

export default function Perfil() {
  const { perfil, usuario, modoDemo } = useAuth();
  const config = useConfiguracoes();
  const acoes = useAcoes();
  const [nome, setNome] = useState("");
  const [peso, setPeso] = useState("");

  useEffect(() => {
    setNome(perfil?.nome ?? "");
    setPeso(perfil?.pesoKg ? String(perfil.pesoKg) : "");
  }, [perfil?.nome, perfil?.pesoKg]);

  const salvarDados = async () => {
    if (!nome.trim()) return avisar("Digite seu nome.");
    const kg = peso ? parseInt(peso, 10) : null;
    await acoes.atualizarPerfil({ nome: nome.trim(), pesoKg: kg && kg > 20 && kg < 300 ? kg : null });
    avisar("Dados salvos!");
  };

  const sair = async () => {
    if (await confirmar("Sair da conta", "Deseja mesmo sair? Os alarmes deste aparelho deixam de tocar até você entrar de novo.", "Sair")) {
      if (suportaNotificacoes) {
        const N = await import("expo-notifications");
        await N.cancelAllScheduledNotificationsAsync().catch(() => {});
      }
      await backend().sair();
    }
  };

  return (
    <Tela>
      <Cabecalho titulo="MEU PERFIL" />
      <View style={ui.conteudo}>
        {modoDemo && <Aviso tipo="alerta" texto="Modo demonstração: os dados ficam somente neste aparelho." />}

        <Cartao>
          <T size={20} weight="900" style={{ marginBottom: 12 }}>MEUS DADOS</T>
          <T size={15} color={cores.textoSecundario} style={{ marginBottom: 12 }}>{usuario?.email}</T>
          <Campo rotulo="Nome" value={nome} onChangeText={setNome} />
          <Campo rotulo="Peso em kg (opcional)" value={peso} onChangeText={(t) => setPeso(t.replace(/\D/g, ""))} keyboardType="number-pad" dica="Usado para sugerir sua meta de água." />
          <Botao titulo="SALVAR DADOS" icone="content-save" onPress={salvarDados} />
        </Cartao>

        <Cartao>
          <T size={20} weight="900" style={{ marginBottom: 12 }}>ACESSIBILIDADE</T>
          <Opcoes<TamanhoFonte>
            rotulo="Tamanho da letra"
            valor={config.tamanhoFonte}
            aoMudar={config.definirTamanhoFonte}
            opcoes={[
              { valor: "normal", texto: "Normal" },
              { valor: "grande", texto: "Grande" },
              { valor: "muito-grande", texto: "Muito grande" },
            ]}
          />
          <Opcoes
            rotulo="Alto contraste"
            valor={config.altoContraste ? "s" : "n"}
            aoMudar={(v) => config.definirAltoContraste(v === "s")}
            opcoes={[
              { valor: "n", texto: "Desligado" },
              { valor: "s", texto: "Ligado" },
            ]}
          />
          <T size={16} color={cores.textoSecundario}>Exemplo de texto com o tamanho escolhido.</T>
        </Cartao>

        <Cartao>
          <T size={20} weight="900" style={{ marginBottom: 12 }}>LEMBRETES</T>
          <Opcoes
            rotulo="Lembrar de beber água (a cada 2h, das 8h às 20h)"
            valor={perfil?.lembreteAgua ? "s" : "n"}
            aoMudar={(v) => acoes.atualizarPerfil({ lembreteAgua: v === "s" })}
            opcoes={[
              { valor: "n", texto: "Não" },
              { valor: "s", texto: "Sim" },
            ]}
          />
          {!suportaNotificacoes && <Aviso tipo="alerta" texto="Na versão web os alarmes só tocam com o app aberto. Instale no celular para receber notificações." />}
        </Cartao>

        <Botao titulo="SAIR DA CONTA" variante="perigo" icone="logout" onPress={sair} />
        <T size={13} color={cores.textoSuave} align="center" style={{ marginTop: 16 }}>
          Tá na Hora! versão {Constants.expoConfig?.version ?? "1.0.0"} • IFTO – Campus Paraíso do Tocantins
        </T>
      </View>
    </Tela>
  );
}
