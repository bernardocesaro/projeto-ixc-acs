import axios from 'axios';

// Endereço da API (definido no arquivo mobile/.env como EXPO_PUBLIC_API_URL).
// Enquanto ele não estiver definido, o app funciona em "modo demonstração",
// com respostas simuladas, para podermos desenvolver as telas sem o backend.
const API_URL = process.env.EXPO_PUBLIC_API_URL;

export const isDemoMode = !API_URL;

const http = axios.create({
  baseURL: API_URL,
  // 60s: o plano grátis do Render leva até ~1 minuto para "acordar" a API
  timeout: 60000,
});

// Coloca o token do cliente em todas as requisições depois do login
export function setAuthToken(token) {
  if (token) {
    http.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete http.defaults.headers.common.Authorization;
  }
}

// Função chamada quando a API recusa o token do cliente (sessão expirada ou inválida).
// Quem registra é o SessionContext, que desloga o cliente e volta para o login.
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

// Toda resposta 401 de uma rota protegida significa que o token não vale mais.
// O login (/auth/client) fica de fora: lá o 401 é só "senha errada".
http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/client');
    if (error.response?.status === 401 && !isLoginRequest && unauthorizedHandler) {
      await unauthorizedHandler();
    }
    return Promise.reject(error);
  },
);

// Espera alguns milissegundos (usado só para simular a rede no modo demonstração)
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Login do cliente com o usuário e a senha do Wi-Fi do roteador.
// PENDÊNCIA: a rota ainda não existe no backend (feature/backend).
// Sugestão de contrato: POST /auth/client { wifiUsername, wifiPassword, device }
//   -> { token, client: { id, name, providerId, providerName } }
export async function loginClient({ wifiUsername, wifiPassword, device }) {
  if (isDemoMode) {
    await wait(800);
    if (wifiPassword.length < 4) {
      const error = new Error('Usuário ou senha do Wi-Fi incorretos.');
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }
    return {
      token: 'demo-token',
      client: {
        id: 1,
        name: wifiUsername,
        providerId: 1,
        providerName: 'Provedor Demonstração',
      },
    };
  }

  try {
    const { data } = await http.post('/auth/client', { wifiUsername, wifiPassword, device });
    return data;
  } catch (error) {
    if (error.response?.status === 401) {
      const authError = new Error('Usuário ou senha do Wi-Fi incorretos.');
      authError.code = 'INVALID_CREDENTIALS';
      throw authError;
    }
    throw new Error('Não foi possível conectar ao servidor. Tente novamente.');
  }
}

// Envia o resultado de um teste para a API (salvo de forma imutável no banco).
// PENDÊNCIA: rota POST /testes ainda não existe no backend.
export async function sendTestResult(test) {
  if (isDemoMode) {
    await wait(500);
    return { ...test, synced: true };
  }

  // A API devolve { id, status, createdAt }. O id do banco fica em serverId para
  // não sobrescrever o id local, que é usado para abrir o resultado no aparelho.
  const { data } = await http.post('/testes', test);
  return { ...test, serverId: data?.id ?? null, synced: true };
}

// Busca se existe um pedido de teste remoto aguardando a resposta do cliente.
// PENDÊNCIA: rota ainda não existe no backend. No modo demonstração não há pedidos.
export async function getPendingRemoteRequest() {
  if (isDemoMode) return null;

  const { data } = await http.get('/autorizacoes/pendente');
  return data ?? null;
}

// Responde a um pedido de teste remoto (AUTORIZADO ou RECUSADO)
export async function answerRemoteRequest(requestId, status) {
  if (isDemoMode) {
    await wait(400);
    return { id: requestId, status };
  }

  const { data } = await http.post(`/autorizacoes/${requestId}/resposta`, { status });
  return data;
}
