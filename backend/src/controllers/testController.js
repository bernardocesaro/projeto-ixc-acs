const testService       = require("../services/testService");
const actionLogService  = require("../services/actionLogService");
const deviceService     = require("../services/deviceService");
const remoteTestService = require("../services/remoteTestService");

const VALID_STATUSES = ["SUCESSO", "ALERTA", "FALHA", "ERRO"];
const VALID_ORIGINS  = ["MANUAL", "REMOTO"];
const VALID_TYPES    = ["COMPLETO", "WIFI", "LATENCIA"];

// Converte para número; vazio ou inválido vira null
// (no iPhone, ssid, dBm e GHz chegam null por limitação do iOS)
function toNumberOrNull(value) {
    if (value === null || value === undefined || value === "") {
        return null;
    }

    const number = Number(value);
    return isNaN(number) ? null : number;
}

// GET /testes
// Filtros opcionais na URL (todos podem ser combinados):
//   ?clienteId=1
//   ?dataInicio=2026-11-01&dataFim=2026-11-30
//   ?status=FALHA
async function getAllTests(req, res) {
    try {
        const { providerId, operatorId } = req.user;
        const { clienteId, dataInicio, dataFim, status } = req.query;

        const filters = {};

        if (clienteId) {
            filters.clientId = Number(clienteId);

            if (!Number.isInteger(filters.clientId)) {
                return res.status(400).json({
                    message: "clienteId deve ser um número"
                });
            }
        }

        if (status) {
            filters.status = status.toUpperCase();

            if (!VALID_STATUSES.includes(filters.status)) {
                return res.status(400).json({
                    message: "status deve ser SUCESSO, ALERTA, FALHA ou ERRO"
                });
            }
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

        const tests = await testService.getAllTests(providerId, filters);

        // Toda ação do operador gera um registro no log
        await actionLogService.createActionLog({
            providerId,
            operatorId,
            action:         "CONSULTA_TESTES",
            affectedEntity: "testes",
            details:        { clienteId, dataInicio, dataFim, status, total: tests.length },
            sourceIp:       req.ip
        });

        res.json(tests);
    } catch (error) {
        console.error("Erro ao buscar os testes: ", error);
        res.status(500).json({
            message: "Erro ao buscar os testes"
        });
    }
}

// POST /testes
// O app manda o resultado de um teste (token do cliente).
// Só INSERT: depois de gravado, o teste não pode ser alterado.
async function createTest(req, res) {
    try {
        const { clientId, providerId } = req.client;
        const body = req.body || {};

        const status = String(body.status || "").toUpperCase();
        const origin = String(body.origin || "MANUAL").toUpperCase();
        const type   = String(body.type || "COMPLETO").toUpperCase();

        if (!VALID_STATUSES.includes(status)) {
            return res.status(400).json({
                message: "status deve ser SUCESSO, ALERTA, FALHA ou ERRO"
            });
        }

        if (!VALID_ORIGINS.includes(origin)) {
            return res.status(400).json({
                message: "origin deve ser MANUAL ou REMOTO"
            });
        }

        if (!VALID_TYPES.includes(type)) {
            return res.status(400).json({
                message: "type deve ser COMPLETO, WIFI ou LATENCIA"
            });
        }

        const startedAt  = new Date(body.startedAt);
        const finishedAt = body.finishedAt ? new Date(body.finishedAt) : null;

        if (!body.startedAt || isNaN(startedAt) || (finishedAt && isNaN(finishedAt))) {
            return res.status(400).json({
                message: "startedAt/finishedAt inválidos (use data ISO, ex: 2026-12-01T20:00:00.000Z)"
            });
        }

        // O aparelho tem que ser do cliente do token
        const device = await deviceService.getClientDevice(providerId, clientId, body.deviceInstallId);

        if (!device) {
            return res.status(400).json({
                message: "Aparelho não encontrado. Faça login novamente no app."
            });
        }

        let operatorId      = null;
        let authorizationId = null;

        // Teste remoto: precisa de um pedido AUTORIZADO pelo cliente
        // e que ainda não tenha teste ligado a ele
        if (origin === "REMOTO") {
            authorizationId = Number(body.authorizationId);

            const authorization = Number.isInteger(authorizationId)
                ? await remoteTestService.getClientRequest(providerId, clientId, authorizationId)
                : null;

            if (!authorization || authorization.status !== "AUTORIZADO" || authorization.testId) {
                return res.status(400).json({
                    message: "Teste remoto sem autorização válida."
                });
            }

            // O teste fica ligado ao operador que pediu
            operatorId = authorization.operatorId;
        }

        const test = await testService.createTest(
            {
                providerId,
                deviceId:           device.id,
                operatorId,
                startedAt,
                finishedAt,
                status,
                origin,
                type,
                authorizedByClient: origin === "REMOTO" ? true : body.authorizedByClient !== false,
                ssid:               body.ssid || null,
                signalStrengthDbm:  toNumberOrNull(body.signalStrengthDbm),
                frequencyGhz:       toNumberOrNull(body.frequencyGhz),
                pingLatencyMs:      toNumberOrNull(body.pingLatencyMs),
                jitterMs:           toNumberOrNull(body.jitterMs),
                packetLossPercent:  toNumberOrNull(body.packetLossPercent),
                otherParameters:    body.otherParameters || undefined
            },
            authorizationId
        );

        // TODO (Semana 6): avisar o dashboard em tempo real pelo Socket.io

        res.status(201).json({
            id:        test.id,
            status:    test.status,
            createdAt: test.createdAt
        });
    } catch (error) {
        console.error("Erro ao gravar o teste: ", error);
        res.status(500).json({
            message: "Erro ao gravar o teste"
        });
    }
}

module.exports = {
    getAllTests,
    createTest
};
