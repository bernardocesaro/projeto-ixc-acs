import AsyncStorage from '@react-native-async-storage/async-storage';

// Chaves usadas no armazenamento local do aparelho
const KEYS = {
  termsAcceptedAt: '@ixcacs/termsAcceptedAt',
  session: '@ixcacs/session',
  installId: '@ixcacs/installId',
  testHistory: '@ixcacs/testHistory',
};

async function readJson(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.warn(`Erro ao ler ${key} do armazenamento`, error);
    return fallback;
  }
}

async function writeJson(key, value) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

// Termos de uso (LGPD): guarda a data/hora do aceite
export async function getTermsAcceptedAt() {
  return readJson(KEYS.termsAcceptedAt, null);
}

export async function saveTermsAcceptedAt(isoDate) {
  await writeJson(KEYS.termsAcceptedAt, isoDate);
}

// Sessão do cliente logado (dados retornados pela API no login)
export async function getSession() {
  return readJson(KEYS.session, null);
}

export async function saveSession(session) {
  await writeJson(KEYS.session, session);
}

export async function clearSession() {
  await AsyncStorage.removeItem(KEYS.session);
}

// Identificador desta instalação do app.
// Usado no lugar do MAC enquanto não houver forma de ler o MAC real (ver services/device.js)
export async function getOrCreateInstallId() {
  const existing = await readJson(KEYS.installId, null);
  if (existing) return existing;

  const newId = `inst-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  await writeJson(KEYS.installId, newId);
  return newId;
}

// Histórico local de testes. Somente inclusão: nenhum teste é editado ou removido
// (os dados de teste são imutáveis depois de enviados).
export async function getTestHistory() {
  return readJson(KEYS.testHistory, []);
}

export async function appendTestToHistory(test) {
  const history = await getTestHistory();
  await writeJson(KEYS.testHistory, [test, ...history]);
}

export async function getTestById(testId) {
  const history = await getTestHistory();
  return history.find((test) => test.id === testId) ?? null;
}
