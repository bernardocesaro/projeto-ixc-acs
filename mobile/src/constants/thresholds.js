// Limites usados para classificar o resultado do teste.
// ATENÇÃO: valores iniciais de referência, devem ser validados com a IXCSoft.
export const thresholds = {
  pingLatencyMs: { alert: 100, fail: 200 }, // maior é pior
  jitterMs: { alert: 30, fail: 50 }, // maior é pior
  packetLossPercent: { alert: 1, fail: 5 }, // maior é pior
  signalStrengthDbm: { alert: -67, fail: -80 }, // menor é pior
};

// Quantidade de medições e tempo limite de cada uma no teste de latência
export const LATENCY_SAMPLES = 10;
export const LATENCY_TIMEOUT_MS = 3000;
