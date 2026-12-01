const remoteTestService = require("../services/remoteTestService");
const clientService     = require("../services/clientService");
const actionLogService  = require("../services/actionLogService");

// POST /testes/remoto (operador, dashboard web)
// Corpo: { "clienteId": 3 }
async function createRemoteTest(req, res) {
    try {
        const { providerId, operatorId } = req.user;
        const clientId = Number((req.body || {}).clienteId);

        if (!Number.isInteger(clientId)) {
            return res.status(400).json({
                message: "clienteId deve ser um número"
            });
        }

        // O cliente tem que ser do provedor do operador (multi-tenant)
        const client = await clientService.getClientById(providerId, clientId);

        if (!client) {
            return res.status(404).json({
                message: "Cliente não encontrado"
            });
        }

        const authorization = await remoteTestService.createRequest(providerId, operatorId, client);

        await actionLogService.createActionLog({
            providerId,
            operatorId,
            action:           "DISPARO_TESTE_REMOTO",
            affectedEntity:   "autorizacoes_teste_remoto",
            affectedEntityId: authorization.id,
            details:          { clienteId: client.id },
            sourceIp:         req.ip
        });

        res.status(201).json({
            id:          authorization.id,
            status:      authorization.status,
            requestedAt: authorization.requestedAt,
            client: {
                id:   client.id,
                name: client.name
            }
        });
    } catch (error) {
        console.error("Erro ao pedir o teste remoto: ", error);
        res.status(500).json({
            message: "Erro ao pedir o teste remoto"
        });
    }
}

// GET /testes/remoto (operador, dashboard web)
// O front chama a cada 5 segundos enquanto espera a resposta do cliente.
// Por isso esta consulta NÃO grava no log: seriam milhares de registros
// por dia numa tabela que não pode ser apagada. O pedido em si
// (DISPARO_TESTE_REMOTO) já fica registrado.
async function getAllRemoteTests(req, res) {
    try {
        const { providerId } = req.user;

        await remoteTestService.expireOldRequests();

        const requests = await remoteTestService.getAllRequests(providerId);

        res.json(requests);
    } catch (error) {
        console.error("Erro ao buscar os testes remotos: ", error);
        res.status(500).json({
            message: "Erro ao buscar os testes remotos"
        });
    }
}

module.exports = {
    createRemoteTest,
    getAllRemoteTests
};
