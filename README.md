# Guia técnico — Frontend web

## 1. Escopo

A responsabilidade desta frente é implementar e manter o painel web para operadores, usando o protótipo do Figma como referência visual. O painel tem as seguintes telas:

- Login.
- Dashboard.
- Grid de testes.
- Teste remoto.
- Relatórios.
- Logs de auditoria.

O código fica na pasta `frontend-web/` (branch `feature/frontend-web`) e consome a API do backend (branch `feature/backend`). Detalhes de cada arquivo e de como rodar estão em `frontend-web/README.md`.

## 2. Tecnologias

- HTML + CSS + JavaScript puro (módulos ES, sem etapa de build).
- Bootstrap 5.3 e Bootstrap Icons, via CDN.
- Chart.js 4 para os gráficos do dashboard, via CDN.
- Firebase Auth (SDK web 12) para o login dos operadores.

A escolha por HTML + JS + Bootstrap, no lugar do React + TypeScript do código exportado do Figma, foi para manter o painel simples e próximo do que a equipe já usa (mesmo padrão do projeto Maintenance-System). O protótipo do Figma continua sendo a referência de cores, layout e conteúdo das telas.

Evitar adicionar bibliotecas novas sem alinhamento da equipe.

## 3. Estrutura

```text
frontend-web/
├── index.html          → login
├── pages/              → dashboard, testes, relatorios, remoto, logs
├── css/style.css       → cores e estilos do protótipo
├── js/
│   ├── firebase.js     → configuração do Firebase
│   ├── api.js          → URL da API, token e apiRequest (todas as chamadas HTTP passam por aqui)
│   ├── layout.js       → menu lateral e cabeçalho
│   ├── format.js       → status, cores e formatação de datas e medidas
│   └── <tela>.js       → lógica de cada tela
└── ROTAS-BACKEND.md    → contrato das rotas entre front e back
```

Cada tela tem um HTML em `pages/` e um JS com o mesmo nome em `js/`.

## 4. Regras de implementação

- Funções pequenas, com uma responsabilidade clara. Código em inglês, comentários em português, `async/await`.
- Toda chamada HTTP usa `apiRequest` (`js/api.js`), que já manda o token do Firebase e trata sessão expirada (401).
- A URL da API fica só em `API_URL` (`js/api.js`).
- Nunca colocar senhas, chaves privadas ou o `.env` do backend no frontend ou no GitHub. O `firebaseConfig` web é público e pode ficar no código.
- Esconder um botão não é controle de autorização: quem decide é o backend.
- Tratar erros de rede, sessão expirada, respostas vazias e rota inexistente (404).
- Usar a formatação de `js/format.js` para datas, horários, ms, dBm, GHz e percentuais.
- Gráficos com legenda, unidades e mensagem quando não houver dados.
- Grid, histórico e logs são somente leitura: não criar ações de editar ou excluir.
- Teste remoto: o teste só roda depois que o cliente autorizar no app. A tela mostra o status do pedido (PENDENTE, AUTORIZADO, RECUSADO, EXPIRADO) e não considera o teste concluído só porque o pedido foi aceito.
- Por enquanto o Teste Remoto confere o status a cada 5 segundos. Quando o backend tiver Socket.io, isso pode virar evento em tempo real.
- Navegação por teclado, foco visível, rótulos nos campos e bom contraste.

## 5. Estados da interface

Cada tela deve mostrar claramente:

- Carregando.
- Sucesso (dados carregados ou ação confirmada).
- Vazio (nenhum resultado).
- Erro (falha na consulta, servidor fora do ar ou rota que ainda não existe).
- Sem autorização (sessão inválida volta para o login).

## 6. Dashboard

Usa os mesmos dados da grid (`GET /testes`). Mostra volume de testes, clientes testados, ping médio, taxa de sucesso, distribuição de status e gráficos da conexão.

Ainda precisa ser alinhado com o backend: fórmula oficial de cada KPI, período padrão e fuso horário, critérios de status, dados incompletos, frequência de atualização e agregação no servidor para grandes volumes.

## 7. Grid de testes

Campos: identificador do teste, cliente, dispositivo, data, hora, SSID, sinal (dBm), frequência (GHz), ping, jitter, perda de pacotes, status e tipo de teste.

Filtros enviados ao backend: `clienteId`, `dataInicio`, `dataFim` (AAAA-MM-DD) e `status` (SUCESSO, ALERTA, FALHA, ERRO). Busca por nome e ordenação são feitas na própria tela. Sem edição nem exclusão.

## 8. Integração com o backend

- API local em `http://localhost:3000`.
- Login: `signInWithEmailAndPassword` no Firebase e depois `POST /auth/operator` com `Authorization: Bearer <token do Firebase>`.
- Rotas já existentes e rotas que o backend ainda precisa criar (`/testes/remoto` e `/logs`): ver `frontend-web/ROTAS-BACKEND.md`.
- O `.env` do backend não fica no GitHub. Ele é compartilhado só entre a equipe.

## 9. Critério de pronto para uma funcionalidade

Uma funcionalidade web está pronta quando:
- Segue o protótipo aprovado ou tem alteração validada pela equipe.
- Funciona com dados reais da API, sem dados fictícios.
- Tem os estados de carregamento, vazio, erro e sucesso.
- Respeita a autenticação e a autorização do backend.
- Não altera o histórico e só mostra dados do provedor do operador.
- Funciona no celular e no computador, e pelo teclado.
- Foi testada em navegador moderno sem erros no console.
- O README foi atualizado se a mudança afeta configuração ou integração.
