const prisma = require("../database/prisma");

// Cria o aparelho na primeira vez que o cliente loga nele;
// nas próximas vezes só atualiza os dados (modelo, versão do sistema...).
// Campo que não veio fica "undefined": o Prisma ignora e não apaga o valor antigo.
async function saveDevice(providerId, clientId, device) {
    const data = {
        clientId,
        model:           device.model || undefined,
        manufacturer:    device.manufacturer || undefined,
        operatingSystem: device.operatingSystem,
        osVersion:       device.osVersion || undefined
    };

    return await prisma.device.upsert({
        where: {
            providerId_installId: {
                providerId,
                installId: device.installId
            }
        },
        update: data,
        create: {
            ...data,
            providerId,
            installId:  device.installId,
            macAddress: device.macAddress || null
        }
    });
};

// Acha o aparelho do cliente pelo installId
async function getClientDevice(providerId, clientId, installId) {
    return await prisma.device.findFirst({
        where: {
            providerId,
            clientId,
            installId
        }
    });
};

module.exports = {
    saveDevice,
    getClientDevice
};
