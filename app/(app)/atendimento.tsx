// Falar com atendente: dúvidas frequentes + canais de contato
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { T } from "@/src/components/T";
import { Botao, Cabecalho, Cartao, Tela, estilos as ui } from "@/src/components/ui";
import { useAuth } from "@/src/context/AuthContext";
import { cores } from "@/src/theme";

const EMAIL = "oficialtanahora.contato@gmail.com";

const PERGUNTAS = [
  {
    p: "Como cadastro um remédio?",
    r: "Na tela inicial toque em MEUS REMÉDIOS e depois no botão vermelho com +. Preencha o nome, a dose, o horário da primeira dose e de quantas em quantas horas deve tomar.",
  },
  {
    p: "O alarme toca com o celular bloqueado?",
    r: "Sim. Os lembretes ficam agendados no próprio celular. Permita as notificações do app e, no Android, deixe o app fora da 'economia de bateria' para não atrasar os alarmes.",
  },
  {
    p: "Como confirmo que tomei o remédio?",
    r: "Quando o alarme aparecer, deslize o botão branco para a direita ou toque em JÁ TOMEI. O registro fica salvo no histórico.",
  },
  {
    p: "Esqueci de tomar. E agora?",
    r: "Não tome dose dobrada por conta própria. Siga a orientação do seu médico ou farmacêutico e registre a dose como pulada.",
  },
  {
    p: "O que acontece quando aperto o SOS?",
    r: "Começa uma contagem de 5 segundos (dá para cancelar). Depois o app prepara uma mensagem com sua localização para os contatos de emergência e mostra atalhos para ligar para o SAMU (192).",
  },
  {
    p: "Como deixo as letras maiores?",
    r: "Toque na sua foto no canto da tela inicial e escolha o tamanho da letra: Normal, Grande ou Muito grande.",
  },
  {
    p: "Um familiar pode me ajudar a usar?",
    r: "Pode sim! Ele pode entrar na sua conta em outro celular com o mesmo e-mail e senha para cadastrar os remédios e acompanhar o histórico.",
  },
];

export default function Atendimento() {
  const { perfil } = useAuth();
  const [aberta, setAberta] = useState<number | null>(0);
  const assunto = encodeURIComponent("Ajuda com o app Tá na Hora!");
  const corpo = encodeURIComponent(`Olá! Meu nome é ${perfil?.nome ?? ""} e preciso de ajuda com:\n\n`);

  return (
    <Tela>
      <Cabecalho titulo="ATENDIMENTO" />
      <View style={ui.conteudo}>
        <Cartao estilo={{ backgroundColor: cores.roxoFundo }}>
          <T size={20} weight="900">Fale com a nossa equipe</T>
          <T size={16} style={{ marginVertical: 8 }}>Respondemos em horário comercial. Em caso de emergência, use o botão SOS.</T>
          <Botao titulo="ENVIAR E-MAIL" icone="email-outline" onPress={() => Linking.openURL(`mailto:${EMAIL}?subject=${assunto}&body=${corpo}`)} />
          <Botao titulo="VISITAR O SITE" icone="web" variante="contorno" onPress={() => Linking.openURL("https://tanahora.online")} estilo={{ marginTop: 10 }} />
        </Cartao>

        <T size={20} weight="900" style={{ marginVertical: 12 }}>DÚVIDAS FREQUENTES</T>
        {PERGUNTAS.map((q, i) => (
          <Cartao key={q.p} estilo={{ padding: 0 }}>
            <Pressable
              onPress={() => setAberta(aberta === i ? null : i)}
              accessibilityRole="button"
              accessibilityState={{ expanded: aberta === i }}
              style={[ui.linha, { padding: 16 }]}
            >
              <T size={18} weight="800" style={{ flex: 1 }}>{q.p}</T>
              <MaterialCommunityIcons name={aberta === i ? "chevron-up" : "chevron-down"} size={30} color={cores.texto} />
            </Pressable>
            {aberta === i && (
              <T size={17} color={cores.textoSecundario} style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
                {q.r}
              </T>
            )}
          </Cartao>
        ))}
      </View>
    </Tela>
  );
}
