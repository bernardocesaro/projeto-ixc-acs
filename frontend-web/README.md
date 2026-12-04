# Frontend Web — IXC ACS

Dashboard web do operador do provedor, feito com HTML + CSS + JavaScript + Bootstrap.
Ele consome a API do backend (branch `feature/backend`).

## Estrutura

```
frontend-web/
├── index.html          → tela de login
├── pages/
│   ├── dashboard.html  → Dashboard (indicadores e gráficos com Chart.js)
│   ├── testes.html     → Grid de Testes (GET /testes com filtros)
│   ├── relatorios.html → Relatórios (resumo, PDF pela impressão e CSV)
│   ├── remoto.html     → Teste Remoto (pede o teste e acompanha a autorização)
│   └── logs.html       → Logs de Auditoria (somente leitura)
├── css/
│   └── style.css       → cores e estilos do protótipo do Figma
└── js/
    ├── firebase.js     → configuração do Firebase (login dos operadores)
    ├── api.js          → endereço da API, token e função apiRequest (usada por todas as telas)
    ├── format.js       → cores de status e formatação, usados pela grid e pelo dashboard
    ├── layout.js       → menu lateral e cabeçalho, iguais em todas as páginas internas
    ├── login.js        → lógica da tela de login
    ├── dashboard.js    → lógica do dashboard
    ├── testes.js       → lógica da Grid de Testes (filtros e ordenação)
    ├── relatorios.js   → lógica dos Relatórios (resumo e exportação)
    ├── remoto.js       → lógica do Teste Remoto
    └── logs.js         → lógica dos Logs de Auditoria
```

## Rotas do backend

As telas Teste Remoto e Logs usam rotas que o backend ainda precisa criar.
O formato combinado está em `ROTAS-BACKEND.md`.

## Como rodar

1. Deixe o backend rodando (`npm run dev` dentro de `backend/`, porta 3000).
2. Na raiz do repositório, rode:

```bash
npx serve frontend-web -l 5500
```

3. Abra http://localhost:5500 e entre com `admin@provedorteste.com` / `admin123` (usuário criado pelo seed do backend).

## Como funciona o login

1. A tela de login entra no **Firebase Auth** com e-mail e senha (`js/login.js`).
2. Com o token do Firebase, chama `POST /auth/operator` no backend, que confere se o usuário é operador, registra o login no log e devolve os dados do operador.
3. Toda chamada à API manda `Authorization: Bearer <token do Firebase>` (`apiRequest` em `js/api.js`).

O `firebaseConfig` do projeto `projetoaplicadoixcacs2026` já está em `js/firebase.js` (esses dados são públicos, não são segredo).
O backend precisa do próprio `.env` (com as chaves do Supabase e do Firebase). Ele não fica no GitHub: peça para a equipe.

Se a API estiver em outra porta, mude `API_URL` em `js/api.js`.
