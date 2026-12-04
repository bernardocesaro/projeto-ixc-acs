import NetInfo from '@react-native-community/netinfo';

import { LATENCY_SAMPLES, LATENCY_TIMEOUT_MS, thresholds } from '../constants/thresholds';

// Endereço usado para medir latência, jitter e perda de pacotes.
// Pode ser trocado no .env (EXPO_PUBLIC_PING_URL), ex.: uma rota /health da nossa API.
const PING_URL = process.env.EXPO_PUBLIC_PING_URL || 'https://www.google.com/generate_204';

// Erro lançado quando o teste é interrompido (ex.: app foi para segundo plano)
export class TestAbortedError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TestAbortedError';
  }
}

// Verifica se o aparelho está conectado em uma rede Wi-Fi.
// PENDÊNCIA: validar também se o IP pertence às faixas do provedor
// (Provider.ipRanges no banco). Isso deve ser feito pela API.
export async function checkWifiConnection() {
  const state = await NetInfo.fetch();
  return {
    isConnected: Boolean(state.isConnected),
    isWifi: state.type === 'wifi',
    type: state.type,
  };
}

// Converte a força do sinal (0 a 100%, informada pelo Android) em dBm aproximado
function percentToDbm(percent) {
  if (percent == null) return null;
  return Math.round(percent / 2 - 100);
}

// Converte a frequência (MHz) em GHz arredondado: 2.4 ou 5
function mhzToGhz(mhz) {
  if (!mhz) return null;
  return mhz < 3000 ? 2.4 : 5;
}

// Lê os dados da rede Wi-Fi: SSID, intensidade do sinal (dBm) e frequência (GHz).
// LIMITAÇÃO: no iPhone (e no Expo Go) o sistema não informa dBm nem frequência,
// e o SSID só aparece com permissão de localização e em um build próprio do app.
export async function collectWifiInfo() {
  const state = await NetInfo.fetch('wifi');
  const details = state.type === 'wifi' ? state.details ?? {} : {};

  return {
    ssid: details.ssid ?? null,
    signalStrengthDbm: percentToDbm(details.strength),
    frequencyGhz: mhzToGhz(details.frequency),
    ipAddress: details.ipAddress ?? null,
  };
}

// Faz uma única medição: tempo de ida e volta de uma requisição HTTP curta
async function measureOnce() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), LATENCY_TIMEOUT_MS);
  const startedAt = Date.now();

  try {
    await fetch(`${PING_URL}?t=${startedAt}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    return Date.now() - startedAt;
  } catch {
    // Sem resposta dentro do tempo limite = pacote perdido
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Mede latência média, jitter (variação entre medições) e perda de pacotes.
// Usa requisições HTTP porque o app não tem acesso a ICMP (ping real).
export async function measureLatency({ onProgress, shouldAbort }) {
  const samples = [];
  let lost = 0;

  for (let i = 0; i < LATENCY_SAMPLES; i += 1) {
    if (shouldAbort?.()) {
      throw new TestAbortedError('O teste foi interrompido porque o app saiu da tela.');
    }

    const elapsed = await measureOnce();
    if (elapsed == null) {
      lost += 1;
    } else {
      samples.push(elapsed);
    }
    onProgress?.((i + 1) / LATENCY_SAMPLES);
  }

  const packetLossPercent = Math.round((lost / LATENCY_SAMPLES) * 100);

  if (samples.length === 0) {
    return { pingLatencyMs: null, jitterMs: null, packetLossPercent };
  }

  const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;

  // Jitter: média da diferença entre medições consecutivas
  let jitterSum = 0;
  for (let i = 1; i < samples.length; i += 1) {
    jitterSum += Math.abs(samples[i] - samples[i - 1]);
  }
  const jitter = samples.length > 1 ? jitterSum / (samples.length - 1) : 0;

  return {
    pingLatencyMs: Math.round(average),
    jitterMs: Math.round(jitter),
    packetLossPercent,
  };
}

// Classifica um valor: 0 = bom, 1 = alerta, 2 = ruim
function rate(value, limits, lowerIsWorse = false) {
  if (value == null) return 0;
  if (lowerIsWorse) {
    if (value <= limits.fail) return 2;
    if (value <= limits.alert) return 1;
    return 0;
  }
  if (value >= limits.fail) return 2;
  if (value >= limits.alert) return 1;
  return 0;
}

// Classifica uma métrica pelo nome (usado para colorir os valores na tela).
// Retorna null quando o valor não foi medido.
export function rateMetric(metric, value) {
  if (value == null || !thresholds[metric]) return null;
  return rate(value, thresholds[metric], metric === 'signalStrengthDbm');
}

// Define o status final do teste (mesmos valores do enum TestStatus do banco)
export function classifyResult(result) {
  if (result.pingLatencyMs == null) return 'ERRO';

  const worst = Math.max(
    rate(result.pingLatencyMs, thresholds.pingLatencyMs),
    rate(result.jitterMs, thresholds.jitterMs),
    rate(result.packetLossPercent, thresholds.packetLossPercent),
    rate(result.signalStrengthDbm, thresholds.signalStrengthDbm, true),
  );

  if (worst === 2) return 'FALHA';
  if (worst === 1) return 'ALERTA';
  return 'SUCESSO';
}
