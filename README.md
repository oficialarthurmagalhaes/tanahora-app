# 💊 Tá na Hora! — App

Aplicativo mobile de **lembrete de remédios pensado para idosos**. Ele mostra quais remédios devem ser tomados e em que horário, toca um alarme na hora certa, registra se a dose foi tomada e ajuda no controle de água, exercícios, receitas, consultas e emergências.

🌐 **Site do projeto:** [tanahora.online](https://tanahora.online/)

<p align="center">
  <img src="https://raw.githubusercontent.com/oficialarthurmagalhaes/sitetanahora/main/assets/images/hero/TelaHome.png" width="200" alt="Tela inicial">
  <img src="https://raw.githubusercontent.com/oficialarthurmagalhaes/sitetanahora/main/assets/images/hero/TelaAlarme.png" width="200" alt="Alarme de remédio">
  <img src="https://raw.githubusercontent.com/oficialarthurmagalhaes/sitetanahora/main/assets/images/hero/TelaMetaDiaria.png" width="200" alt="Meta diária de água">
</p>

## ✨ Funcionalidades

| Requisito | Onde está |
| --- | --- |
| **RF001** Cadastro de usuário | `app/(auth)/cadastro.tsx` |
| **RF002** Login (com "esqueci minha senha") | `app/(auth)/login.tsx` |
| **RF003** Logout | `app/(app)/perfil.tsx` |
| **RF004** Solicitar socorro (SOS com contagem, localização, SMS/WhatsApp para contatos e atalhos 192/193/190) | `app/(app)/sos.tsx`, `app/(app)/contatos/` |
| **RF005** Listar medicamentos (doses de hoje + todos) | `app/(app)/remedios/index.tsx` |
| **RF006** Adicionar/editar medicamento (nome, dosagem, frequência, duração, estoque, cor) | `app/(app)/remedios/novo.tsx` |
| **RF007** Tocar alarme (notificações locais agendadas, adiar 10 min) | `src/services/notificacoes.ts`, `app/(app)/alarme.tsx` |
| **RF008** Listar receitas (cadastro, validade, ligar para o consultório) | `app/(app)/receitas/` |
| **RF009** Confirmar ingestão (deslizar para confirmar, data e hora salvas) | `app/(app)/alarme.tsx` |
| **RF010** Registrar consumo de água (meta, 200/350 ml/outro valor, gráfico de 7 dias) | `app/(app)/agua.tsx` |
| **RNF001** Acessibilidade (tamanho de letra, alto contraste, leitor de tela, botões grandes) | `src/components/`, `app/(app)/perfil.tsx` |

Extras: exercícios diários, calendário de consultas com lembrete, histórico de adesão com **relatório em PDF**, central de ajuda (FAQ + e-mail) e **modo demonstração** (funciona sem Firebase).

## 🛠️ Tecnologias

- [React Native](https://reactnative.dev/) + [Expo SDK 54](https://expo.dev/) e Expo Router
- TypeScript
- [Firebase](https://firebase.google.com/) Authentication + Firestore
- expo-notifications (alarmes), expo-location + expo-sms (SOS), expo-print + expo-sharing (PDF)

## ▶️ Como rodar o projeto

1. Instale as dependências:
   ```bash
   npm install
   ```
2. (Opcional) Configure o Firebase — sem isso o app roda em **modo demonstração**, salvando os dados só no aparelho:
   - Crie um projeto no [Console do Firebase](https://console.firebase.google.com/)
   - Ative **Authentication → E-mail/senha** e o **Firestore Database**
   - Em *Firestore → Regras*, cole o conteúdo de [`firestore.rules`](firestore.rules) e publique
   - Copie o modelo de variáveis e preencha com os dados do app da Web do seu projeto:
     ```bash
     cp .env.example .env
     ```
   > O `.env` está no `.gitignore`. As chaves do Firebase Web não são secretas (quem protege os dados são as regras do Firestore), mas assim cada pessoa usa o próprio projeto.
3. Inicie o app:
   ```bash
   npx expo start
   ```
   Abra no celular com o **Expo Go** (lendo o QR Code), num emulador, ou aperte `w` para a versão web.

### Gerar o APK para instalar no Android

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

## 🗂️ Estrutura

```
app/
├── _layout.tsx            # provedores + proteção das telas por login
├── (auth)/                # login e cadastro
└── (app)/                 # telas internas
    ├── _layout.tsx        # agenda os alarmes e abre o alarme ao tocar na notificação
    ├── index.tsx          # tela inicial
    ├── alarme.tsx         # alarme / confirmar ingestão
    ├── remedios/          # lista e cadastro de remédios
    ├── receitas/          # lista e cadastro de receitas
    ├── calendario/        # consultas
    ├── contatos/          # contatos de emergência
    ├── exercicios/        # treino de hoje
    ├── agua.tsx  sos.tsx  historico.tsx  atendimento.tsx  perfil.tsx
src/
├── components/            # componentes visuais acessíveis (T, Botao, Campo...)
├── context/               # usuário logado e preferências de acessibilidade
├── services/              # Firebase, modo demonstração e notificações
├── utils/                 # datas e cálculo dos horários das doses
└── types.ts               # modelos de dados
```

### Banco de dados (Firestore)

Tudo fica dentro do documento do usuário, então cada pessoa só vê os próprios dados:

```
users/{uid}                      perfil (nome, meta de água, peso...)
users/{uid}/medicamentos/{id}
users/{uid}/ingestoes/{id}       confirmações de dose (RF009)
users/{uid}/receitas/{id}
users/{uid}/agua/{id}
users/{uid}/exercicios/{id}      users/{uid}/exerciciosFeitos/{id}
users/{uid}/consultas/{id}
users/{uid}/contatos/{id}        users/{uid}/alertasSos/{id}
```

> Se você usava a versão anterior (coleções `medicamentos`, `receitas` e `exercicios` na raiz), esses dados não aparecem mais — cadastre novamente dentro da sua conta.

## 🤝 Equipe

Arthur da Silva Magalhães, Evelyn Dias, Maria Clara Carvalho Alves e Yasmin Braga Duarte de Oliveira.

---

👨‍💻 Desenvolvido por [Arthur Magalhães](https://github.com/oficialarthurmagalhaes)
