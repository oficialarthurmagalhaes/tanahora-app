# 💊 Tá na Hora! — App

Aplicativo mobile de **lembrete de remédios pensado para idosos**. Ele mostra quais remédios devem ser tomados e em que horário, para evitar esquecimentos e trocas de medicamento.

🌐 **Site do projeto:** [tanahora.online](https://tanahora.online/)

<p align="center">
  <img src="https://raw.githubusercontent.com/oficialarthurmagalhaes/sitetanahora/main/assets/images/hero/TelaHome.png" width="200" alt="Tela inicial">
  <img src="https://raw.githubusercontent.com/oficialarthurmagalhaes/sitetanahora/main/assets/images/hero/TelaAlarme.png" width="200" alt="Alarme de remédio">
  <img src="https://raw.githubusercontent.com/oficialarthurmagalhaes/sitetanahora/main/assets/images/hero/TelaMetaDiaria.png" width="200" alt="Meta diária de água">
</p>

## ✨ Funcionalidades

- 🏠 **Início** com saudação e atalhos para as funções do dia
- 💊 **Cadastro e lista de remédios** (nome, dosagem, horário e intervalo)
- ⏰ **Alarme** mostrando o próximo remédio a tomar
- 📄 **Receitas** médicas organizadas
- 🏃 **Exercícios** da rotina do dia
- 💧 **Meta diária de água**
- 🆘 **Tela de SOS** para emergências

## 🛠️ Tecnologias

- [React Native](https://reactnative.dev/) com [Expo](https://expo.dev/) e Expo Router
- TypeScript
- [Firebase Firestore](https://firebase.google.com/docs/firestore) como banco de dados

## ▶️ Como rodar o projeto

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Configure o Firebase:
   - Crie um projeto no [Console do Firebase](https://console.firebase.google.com/) e ative o **Firestore**
   - Em **Authentication > Método de login**, ative o provedor **Anônimo** (o app entra sozinho, sem tela de login)
   - Em **Firestore Database > Regras**, cole as regras abaixo e clique em **Publicar**:
     ```
     rules_version = '2';
     service cloud.firestore {
       match /databases/{database}/documents {
         match /{document=**} {
           allow read, write: if request.auth != null;
         }
       }
     }
     ```
   - Copie o modelo de configuração:
     ```bash
     cp .env.example .env.local
     ```
   - Preencha o `.env.local` com os dados do seu projeto (Configurações do projeto > Seus apps)

   > O `.env.local` está no `.gitignore`, então suas chaves não são enviadas ao GitHub.

   > **Alarmes:** os lembretes usam notificações locais (`expo-notifications`). Na primeira vez que cadastrar um remédio, permita as notificações. Na lista de remédios, o botão **Testar alarme** dispara um alarme em 5 segundos.

3. Inicie o app:
   ```bash
   npx expo start
   ```
   Abra no celular com o app **Expo Go** (lendo o QR Code) ou em um emulador Android/iOS.

## 📲 Gerar o app instalável (APK Android)

O build é feito na nuvem pelo [EAS Build](https://docs.expo.dev/build/introduction/), com uma conta gratuita do Expo.

1. Instale a CLI e entre na sua conta (crie em [expo.dev](https://expo.dev/signup) se não tiver):
   ```bash
   npm install -g eas-cli
   eas login
   eas init
   ```
2. Envie as chaves do Firebase para o EAS (o `.env.local` não vai junto no build, porque está no `.gitignore`). Para cada linha do `.env.local`:
   ```bash
   eas env:create --environment preview --visibility plaintext --name EXPO_PUBLIC_FIREBASE_API_KEY --value "sua-chave"
   ```
   (repita para `AUTH_DOMAIN`, `PROJECT_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID` e `APP_ID`)
3. Gere o APK:
   ```bash
   eas build --platform android --profile preview
   ```
4. Quando terminar (uns 10 a 20 minutos), o terminal mostra um link e um QR Code. Abra no celular Android, baixe o `.apk` e instale (o Android pede para permitir "instalar apps de fontes desconhecidas").

> O perfil `production` do `eas.json` gera o `.aab` para publicar na Play Store.

## 🗂️ Estrutura

```
app/
├── (tabs)/
│   ├── index.tsx              # tela inicial
│   ├── cadastro-remedio.tsx   # cadastro de medicamentos
│   ├── lista-remedios.tsx     # lista de medicamentos
│   ├── alarme-remedio.tsx     # alarme do próximo remédio
│   ├── lista-receitas.tsx     # receitas
│   ├── lista-atividades.tsx   # exercícios
│   ├── tela-meta-agua.tsx     # meta de água
│   └── tela-sos.tsx           # emergência
src/
├── config/firebase.ts         # conexão com o Firebase (lê o .env.local)
├── services/
│   ├── medicamentos.ts        # leitura e gravação de remédios no Firestore
│   └── notificacoes.ts        # agendamento dos alarmes
├── types/medicamento.ts
└── utils/doses.ts             # cálculo dos horários das doses
```

O Firestore usa as coleções `medicamentos`, `doses_tomadas`, `agua`, `receitas` e `exercicios`.

## 🤝 Equipe

Arthur da Silva Magalhães, Evelyn Dias, Maria Clara Carvalho Alves e Yasmin Braga Duarte de Oliveira.

---

👨‍💻 Desenvolvido por [Arthur Magalhães](https://github.com/oficialarthurmagalhaes)
