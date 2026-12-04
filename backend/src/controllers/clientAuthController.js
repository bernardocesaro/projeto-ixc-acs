const bcrypt = require("bcryptjs");
const jwt    = require("jsonwebtoken");

const clientService = require("../services/clientService");
const deviceService = require("../services/deviceService");

const VALID_SYSTEMS = ["ANDROID", "IOS", "OUTRO"];

// POST /auth/client
// Login do cliente no app com o usuário e a senha do Wi-Fi.
// Corpo: { wifiUsername, wifiPassword, device: { installId, model, ... } }
async function loginClient(req, res) {
    try {
        const { wifiUsername, wifiPassword, device } = req.body || {};

        if (!wifiUsername || !wifiPassword) {
            return res.status(400).json({
                message: "Informe o usuário e a senha do Wi-Fi."
            });
        }

        if (!device || !device.installId) {
            return res.status(400).json({
                message: "Dados do aparelho não informados (installId)."
            });
        }

        const client = await clientService.getClientByWifiUsername(wifiUsername);

        // Mesma mensagem para usuário inexistente, sem senha cadastrada
        // ou senha errada, para não revelar quais usuários existem
        const passwordMatches = client && client.wifiPasswordHash
            ? await bcrypt.compare(wifiPassword, client.wifiPasswordHash)
            : false;

        if (!passwordMatches) {
            return res.status(401).json({
                message: "Usuário ou senha do Wi-Fi incorretos."
            });
        }

        if (client.contractStatus !== "ATIVO") {
            return res.status(403).json({
                message: "Seu contrato não está ativo. Fale com o seu provedor."
            });
        }

        const operatingSystem = VALID_SYSTEMS.includes(device.operatingSystem)
            ? device.operatingSystem
            : "OUTRO";

        const savedDevice = await deviceService.saveDevice(client.providerId, client.id, {
            ...device,
            operatingSystem
        });

        // Token próprio do app (não é do Firebase).
        // "type" separa o token do cliente de qualquer outro token.
        const token = jwt.sign(
            {
                type:       "client",
                clientId:   client.id,
                providerId: client.providerId
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_CLIENT_EXPIRES_IN || "30d" }
        );

        res.json({
            token,
            client: {
                id:           client.id,
                name:         client.name,
                providerId:   client.providerId,
                providerName: client.provider.name
            },
            deviceId: savedDevice.id
        });
    } catch (error) {
        console.error("Erro no login do cliente: ", error);
        res.status(500).json({
            message: "Erro ao fazer login"
        });
    }
}

module.exports = {
    loginClient
};
