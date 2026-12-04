import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { getOrCreateInstallId } from './storage';

// Converte o sistema do aparelho para o enum OperatingSystem do banco
function mapOperatingSystem() {
  if (Platform.OS === 'ios') return 'IOS';
  if (Platform.OS === 'android') return 'ANDROID';
  return 'OUTRO';
}

// Coleta as informações do aparelho que vão para a tabela "dispositivos".
//
// PENDÊNCIA (MAC): iOS e Android 10+ não permitem que apps leiam o MAC real
// do aparelho. Por enquanto usamos um identificador gerado na instalação
// (installId). O time precisa decidir com a IXCSoft como identificar o
// dispositivo (ex.: o IXC ACS informar o MAC visto pelo roteador via TR-069).
export async function getDeviceInfo() {
  const installId = await getOrCreateInstallId();

  return {
    installId,
    macAddress: null,
    model: Device.modelName ?? 'Aparelho desconhecido',
    manufacturer: Device.manufacturer ?? null,
    operatingSystem: mapOperatingSystem(),
    osVersion: Device.osVersion ?? null,
    isPhysicalDevice: Device.isDevice,
  };
}
