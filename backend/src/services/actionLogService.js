const prisma = require("../database/prisma");

// Grava uma ação do operador no log.
// A tabela logs_acoes só aceita INSERT (UPDATE e DELETE são bloqueados no banco).
async function createActionLog(data) {
    return await prisma.actionLog.create({
        data
    });
};

// Lista os logs do provedor, com filtros opcionais (só leitura)
async function getAllActionLogs(providerId, filters) {
    const where = {
        providerId
    };

    if (filters.action) {
        where.action = filters.action;
    }

    if (filters.startDate || filters.endDate) {
        where.createdAt = {};

        if (filters.startDate) {
            where.createdAt.gte = filters.startDate;
        }

        if (filters.endDate) {
            where.createdAt.lte = filters.endDate;
        }
    }

    return await prisma.actionLog.findMany({
        where,
        orderBy: {
            createdAt: "desc"
        },
        take: 500,
        select: {
            id:               true,
            action:           true,
            affectedEntity:   true,
            affectedEntityId: true,
            details:          true,
            sourceIp:         true,
            createdAt:        true,
            operator: {
                select: {
                    id:   true,
                    name: true
                }
            }
        }
    });
};

module.exports = {
    createActionLog,
    getAllActionLogs
};
