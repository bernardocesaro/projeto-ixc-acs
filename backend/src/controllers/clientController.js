const clientService    = require("../services/clientService");
const actionLogService = require("../services/actionLogService");

// GET /clientes (operador, dashboard web)
// Lista os clientes do provedor com os aparelhos de cada um.
// Usado na tela de Teste Remoto (assim aparecem também clientes
// que ainda não fizeram nenhum teste).
async function getAllClients(req, res) {
    try {
        const { providerId, operatorId } = req.user;

        const clients = await clientService.getAllClients(providerId);

        await actionLogService.createActionLog({
            providerId,
            operatorId,
            action:         "CONSULTA_CLIENTES",
            affectedEntity: "clientes",
            details:        { total: clients.length },
            sourceIp:       req.ip
        });

        res.json(clients);
    } catch (error) {
        console.error("Erro ao buscar os clientes: ", error);
        res.status(500).json({
            message: "Erro ao buscar os clientes"
        });
    }
}

module.exports = {
    getAllClients
};
