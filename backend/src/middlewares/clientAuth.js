// Middleware de autenticação dos clientes do app mobile.
// O cliente NÃO usa Firebase (quem usa é o operador do web): ele recebe
// um JWT próprio no POST /auth/client e manda esse token no cabeçalho
// "Authorization: Bearer <token>". Aqui conferimos o token com o JWT_SECRET.
const jwt = require("jsonwebtoken");

async function authenticateClient(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Token não informado"
        });
    }

    // Tira o "Bearer " da frente e fica só com o token
    const token = header.replace("Bearer ", "");

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);

        // Só aceita token gerado para cliente (não para outro tipo de usuário)
        if (payload.type !== "client") {
            return res.status(401).json({
                message: "Token inválido ou expirado"
            });
        }

        // As rotas do app usam req.client para saber quem é o cliente
        // e de qual provedor ele é (multi-tenant)
        req.client = {
            clientId:   payload.clientId,
            providerId: payload.providerId
        };

        next();
    } catch (error) {
        return res.status(401).json({
            message: "Token inválido ou expirado"
        });
    }
}

module.exports = authenticateClient;
