const remoteTestService = require("../services/remoteTestService");

const VALID_ANSWERS = ["AUTORIZADO", "RECUSADO"];

// GET /autorizacoes/pendente (cliente, app)
// Devolve o pedido de teste remoto pendente mais recente, ou null
async function getPendingAuthorization(req, res) {
    try {
        const { clientId, providerId } = req.client;

        await remoteTestService.expireOldRequests();

        const request = await remoteTestService.getPendingRequest(providerId, clientId);

        if (!request) {
            return res.json(null);
        }

        res.json({
            id:           request.id,
            requestedAt:  request.requestedAt,
            providerName: request.provider.name
        });
    } catch (error) {
        console.error("Erro ao buscar o pedido pendente: ", error);
        res.status(500).json({
            message: "Erro ao buscar o pedido pendente"
        });
    }
}

// POST /autorizacoes/:id/resposta (cliente, app)
// Corpo: { "status": "AUTORIZADO" } ou { "status": "RECUSADO" }
async function answerAuthorization(req, res) {
    try {
        const { clientId, providerId } = req.client;
        const id     = Number(req.params.id);
        const status = String((req.body || {}).status || "").toUpperCase();

        if (!Number.isInteger(id)) {
            return res.status(400).json({
                message: "id inválido"
            });
        }

        if (!VALID_ANSWERS.includes(status)) {
            return res.status(400).json({
                message: "status deve ser AUTORIZADO ou RECUSADO"
            });
        }

        await remoteTestService.expireOldRequests();

        // O pedido tem que ser do cliente do token
        const request = await remoteTestService.getClientRequest(providerId, clientId, id);

        if (!request) {
            return res.status(404).json({
                message: "Pedido não encontrado"
            });
        }

        if (request.status !== "PENDENTE") {
            return res.status(409).json({
                message: "Este pedido não está mais pendente."
            });
        }

        const updated = await remoteTestService.answerRequest(id, status);

        res.json({
            id:          updated.id,
            status:      updated.status,
            respondedAt: updated.respondedAt
        });
    } catch (error) {
        console.error("Erro ao responder o pedido: ", error);
        res.status(500).json({
            message: "Erro ao responder o pedido"
        });
    }
}

module.exports = {
    getPendingAuthorization,
    answerAuthorization
};
