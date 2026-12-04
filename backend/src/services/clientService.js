const prisma = require("../database/prisma");

// Procura o cliente pelo usuário do Wi-Fi.
// Atenção: usuario_wifi é único por provedor, não no banco todo. Por
// enquanto pegamos o primeiro; se dois provedores tiverem o mesmo usuário,
// o app vai precisar mandar também o provedor.
async function getClientByWifiUsername(wifiUsername) {
    return await prisma.client.findFirst({
        where: {
            wifiUsername
        },
        include: {
            provider: {
                select: {
                    name: true
                }
            }
        }
    });
};

async function getClientById(providerId, id) {
    return await prisma.client.findFirst({
        where: {
            id,
            providerId
        }
    });
};

// Lista os clientes do provedor com os aparelhos de cada um
async function getAllClients(providerId) {
    return await prisma.client.findMany({
        where: {
            providerId
        },
        orderBy: {
            name: "asc"
        },
        select: {
            id:             true,
            name:           true,
            contractStatus: true,
            devices: {
                select: {
                    id:    true,
                    model: true
                }
            }
        }
    });
};

module.exports = {
    getClientByWifiUsername,
    getClientById,
    getAllClients
};
