# Firebase — ambiente isolado de testes

Este diretório contém apenas a configuração e os testes do Firestore para o CULTURA DE RUA. Não é usado pelo site estático atual.

## Pré-requisitos

- Node.js 20 ou superior
- Firebase CLI compatível com a versão atual
- Java compatível com o Firebase Emulator
- Dependências deste diretório instaladas com `npm install`

## Executar os testes localmente

Na raiz do repositório:

```bash
npm --prefix firebase install
firebase emulators:exec --only firestore --project cultura-de-rua-rules-test "npm --prefix firebase run test:rules"
```

O Emulator usa o projeto fictício `cultura-de-rua-rules-test`; não conecta nem escreve no projeto Firebase real.

## Criar o projeto Cloud (ação separada)

1. Criar um projeto de desenvolvimento no Firebase Console.
2. Selecionar o plano Spark e não adicionar faturamento.
3. Criar Firestore em `southamerica-east1` (São Paulo); a localização é permanente.
4. Habilitar Email/Password em Authentication.
5. Configurar domínio autorizado apenas para os domínios de desenvolvimento e produção aprovados.
6. Não publicar as regras até a suíte do Emulator passar e houver revisão final.
7. Não gerar, versionar ou compartilhar service account keys.

Console: https://console.firebase.google.com/

## Observações

- O projeto Cloud ainda não foi criado por este commit.
- Nenhum teste foi executado neste ambiente; o código de testes está preparado para execução no Emulator.
- O plano Spark não inclui Cloud Storage para novos buckets; upload de mídia continua fora do escopo.
- Não ativar Blaze nem adicionar forma de pagamento. Se um recurso exigir upgrade, interromper e reavaliar.
