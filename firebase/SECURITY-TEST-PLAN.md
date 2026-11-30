# CULTURA DE RUA — plano de validação das regras Firestore

Status: roteiro preparado; ainda não executado.
Branch: infra/firebase-security-draft
Arquivo de regras: firebase/firestore.rules

## Pré-condições

- Projeto Firebase de testes isolado do ambiente oficial.
- Firebase Emulator Suite e Rules Unit Testing configurados em ambiente autorizado.
- Usuários de teste A e B.
- Usuário administrador de teste com custom claim `admin: true`, emitida somente por ambiente confiável.
- Nenhuma chave privada, service account ou segredo deve ser versionado.

## Matriz de testes

| Caso | Operação | Resultado esperado |
|---|---|---|
| T01 | Leitura sem autenticação em qualquer coleção | Negada |
| T02 | Usuário A lê perfis autenticado | Permitida |
| T03 | Usuário A cria documento em users/A | Permitida com campos e timestamps válidos |
| T04 | Usuário A cria documento em users/B | Negada |
| T05 | Usuário A altera o próprio displayName | Permitida |
| T06 | Usuário A altera username ou createdAt | Negada |
| T07 | Usuário A cria usernameRegistry/{username} para si | Permitida se livre e válido |
| T08 | Usuário B tenta criar username já reservado | Negada pela existência do documento |
| T09 | Usuário lista usernameRegistry | Negada |
| T10 | Usuário A cria publicação própria válida | Permitida |
| T11 | Usuário A altera publicação de B | Negada |
| T12 | Usuário A lê publicação publicada | Permitida |
| T13 | Usuário A lê rascunho de B | Negada |
| T14 | Usuário A comenta publicação publicada | Permitida |
| T15 | Usuário A comenta publicação em rascunho | Negada |
| T16 | Usuário comum cria ou altera evento | Negada |
| T17 | Administrador com custom claim cria/edita evento | Permitida |
| T18 | Usuário tenta acessar coleção não declarada | Negada |

## Critérios para aprovação

1. Todos os casos acima passam no Emulator.
2. Testes negativos confirmam negação, não apenas ausência de erro no frontend.
3. Consultas do aplicativo respeitam as condições das regras; Firestore Rules não filtram resultados automaticamente.
4. Nenhuma credencial administrativa é enviada ao navegador.
5. A revisão das regras e dos índices necessários é concluída antes de publicar.

## Pendências conhecidas antes de produção

- Validar sintaxe e limites de chamadas `get/exists` no Emulator.
- Definir fluxo confiável de reserva e alteração de username, idealmente em transação ou backend controlado.
- Definir esquema e validações completas de eventos e categorias.
- Definir moderação, denúncias, bloqueios e limites anti-spam.
- Definir política de retenção, exclusão de conta e exportação de dados.
- Confirmar região do Firestore antes da criação; região não pode ser alterada depois.
- Verificar se autenticação por e-mail, domínios autorizados e templates estão configurados.
- Não habilitar Storage no plano Spark; uploads ficam fora do escopo inicial.

## Aviso

Este arquivo é um plano de teste, não evidência de que os testes foram executados. As regras são um rascunho de desenvolvimento e não devem ser publicadas em produção sem compilação, testes automatizados e revisão.
