const prisma = require("../database/prisma");

// Pedidos de teste remoto sem resposta depois deste tempo viram EXPIRADO
const EXPIRATION_MINUTES = 10;

// Marca como EXPIRADO os pedidos pendentes antigos.
// (O UPDATE é na tabela de autorizações, que pode ser alterada.)
async function expireOldRequests() {
    const limit = new Date(Date.now() - EXPIRATION_MINUTES * 60 * 1000);

    return await prisma.remoteTestAuthorization.updateMany({
        where: {
            status: "PENDENTE",
            requestedAt: {
                lt: limit // lt = menor que
            }
        },
        data: {
            status:      "EXPIRADO",
            respondedAt: new Date()
        }
    });
};

// Operador pede um teste remoto: cria o pedido e a notificação para o app
async function createRequest(providerId, operatorId, client) {
    const authorization = await prisma.remoteTestAuthorization.create({
        data: {
            providerId,
            operatorId,
            clientId: client.id
        }
    });

    // Mensagem em linguagem simples, sem termos técnicos
    await prisma.notification.create({
        data: {
            providerId,
            clientId: client.id,
            type:     "SOLICITACAO_TESTE_REMOTO",
            message:  "Seu provedor quer verificar a qualidade da sua internet. Você autoriza um teste rápido agora?"
        }
    });

    return authorization;
};

// Histórico dos pedidos do provedor (mais novo primeiro)
async function getAllRequests(providerId) {
    return await prisma.remoteTestAuthorization.findMany({
        where: {
            providerId
        },
        orderBy: {
            requestedAt: "desc"
        },
        take: 100,
        select: {
            id:          true,
            status:      true,
            requestedAt: true,
            respondedAt: true,
            client: {
                select: {
                    id:   true,
                    name: true
                }
            },
            test: {
                select: {
                    id:     true,
                    status: true
                }
            }
        }
    });
};

// Pedido pendente mais recente do cliente (ou null)
async function getPendingRequest(providerId, clientId) {
    return await prisma.remoteTestAuthorization.findFirst({
        where: {
            providerId,
            clientId,
            status: "PENDENTE"
        },
        orderBy: {
            requestedAt: "desc"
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

async function getClientRequest(providerId, clientId, id) {
    return await prisma.remoteTestAuthorization.findFirst({
        where: {
            id,
            providerId,
            clientId
        }
    });
};

// Cliente responde o pedido (AUTORIZADO ou RECUSADO)
async function answerRequest(id, status) {
    return await prisma.remoteTestAuthorization.update({
        where: {
            id
        },
        data: {
            status,
            respondedAt: new Date()
        }
    });
};

module.exports = {
    expireOldRequests,
    createRequest,
    getAllRequests,
    getPendingRequest,
    getClientRequest,
    answerRequest
};
