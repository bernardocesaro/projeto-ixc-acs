const actionLogService = require("../services/actionLogService");

// GET /logs (operador, dashboard web)
// Filtros opcionais: ?dataInicio=AAAA-MM-DD&dataFim=AAAA-MM-DD&acao=LOGIN
async function getAllLogs(req, res) {
    try {
        const { providerId, operatorId } = req.user;
        const { dataInicio, dataFim, acao } = req.query;

        const filters = {};

        if (acao) {
            filters.action = acao.toUpperCase();
        }

        if (dataInicio) {
            filters.startDate = new Date(dataInicio);

            if (isNaN(filters.startDate)) {
                return res.status(400).json({
                    message: "dataInicio inválida (use AAAA-MM-DD)"
                });
            }
        }

        if (dataFim) {
            // Soma o horário final do dia para incluir o dia inteiro
            filters.endDate = new Date(`${dataFim}T23:59:59.999Z`);

            if (isNaN(filters.endDate)) {
                return res.status(400).json({
                    message: "dataFim inválida (use AAAA-MM-DD)"
                });
            }
        }

        const logs = await actionLogService.getAllActionLogs(providerId, filters);

        // Consultar os logs também é uma ação do operador
        await actionLogService.createActionLog({
            providerId,
            operatorId,
            action:         "CONSULTA_LOGS",
            affectedEntity: "logs_acoes",
            details:        { dataInicio, dataFim, acao, total: logs.length },
            sourceIp:       req.ip
        });

        res.json(logs);
    } catch (error) {
        console.error("Erro ao buscar os logs: ", error);
        res.status(500).json({
            message: "Erro ao buscar os logs"
        });
    }
}

module.exports = {
    getAllLogs
};
