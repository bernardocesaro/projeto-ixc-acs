# Rotas que o front web usa

Este arquivo é o "combinado" entre o front web e o backend.
Todas as rotas exigem o cabeçalho `Authorization: Bearer <ID token do Firebase>`
(o middleware `authenticate` já faz isso) e devem filtrar por `req.user.providerId`.
Erros sempre no formato `{ "message": "..." }`.

## Já existem no backend

| Método | Rota | Usada em |
|---|---|---|
| POST | `/auth/operator` | Login (`js/login.js`) |
| GET | `/testes?clienteId&dataInicio&dataFim&status` | Grid, Dashboard, Relatórios, lista de clientes do Teste Remoto |

## Ainda precisam ser criadas

Enquanto não existirem, as telas mostram "ainda não existe no backend" (o front trata o 404).

### 1. `POST /testes/remoto`: pedir um teste remoto

Corpo:
```json
{ "clienteId": 3 }
```
O que o backend faz:
- confere se o cliente é do provedor do operador;
- cria um registro em `autorizacoes_teste_remoto` com `status = PENDENTE`;
- registra `DISPARO_TESTE_REMOTO` em `logs_acoes`;
- avisa o app do cliente (notificação).

Resposta `201`:
```json
{
  "id": 15,
  "status": "PENDENTE",
  "requestedAt": "2026-11-29T20:00:00.000Z",
  "client": { "id": 3, "name": "Pedro Alves" }
}
```

### 2. `GET /testes/remoto`: histórico dos pedidos

Do mais novo para o mais antigo. O front confere essa rota a cada 5 segundos
enquanto espera o cliente responder (depois isso pode virar evento do Socket.io).

Resposta `200`:
```json
[
  {
    "id": 15,
    "status": "AUTORIZADO",
    "requestedAt": "2026-11-29T20:00:00.000Z",
    "respondedAt": "2026-11-29T20:00:40.000Z",
    "client": { "id": 3, "name": "Pedro Alves" },
    "test": { "id": 120, "status": "SUCESSO" }
  }
]
```
`status`: `PENDENTE`, `AUTORIZADO`, `RECUSADO` ou `EXPIRADO`.
`test` é `null` enquanto o teste não rodou.

> Atenção: `GET /testes/remoto` precisa ser declarada **antes** de qualquer `GET /testes/:id`
> no `testRoutes.js`, senão o Express entende "remoto" como um id.

### 3. `GET /logs`: logs de auditoria

Filtros opcionais: `?dataInicio=AAAA-MM-DD&dataFim=AAAA-MM-DD&acao=LOGIN`.
Só leitura (a tabela não aceita UPDATE/DELETE). Do mais novo para o mais antigo.
Sugestão: limitar a 500 registros.

Resposta `200`:
```json
[
  {
    "id": 88,
    "action": "CONSULTA_TESTES",
    "affectedEntity": "testes",
    "affectedEntityId": null,
    "details": { "status": "FALHA", "total": 3 },
    "sourceIp": "::1",
    "createdAt": "2026-11-29T19:55:00.000Z",
    "operator": { "id": 1, "name": "Administrador Teste" }
  }
]
```
Ações que o front já sabe mostrar com nome amigável: `LOGIN`, `LOGIN_FALHA`,
`CONSULTA_TESTES`, `DISPARO_TESTE_REMOTO`, `RELATORIO_GERADO`.

### 4. (Futuro) `GET /clientes`

Hoje a lista de clientes do Teste Remoto é montada a partir dos testes, então
clientes que nunca fizeram teste não aparecem. Uma rota `GET /clientes`
(`[{ id, name, devices: [{ id, model }] }]`) resolveria isso.

### 5. (Futuro) `GET /relatorios`

O PDF hoje é gerado pela impressão do navegador. Quando o backend tiver a rota
com PDFKit, ela também deve registrar `RELATORIO_GERADO` no log.
