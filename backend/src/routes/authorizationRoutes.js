const express = require("express");
const router  = express.Router();

const authenticateClient = require("../middlewares/clientAuth");
const {
    getPendingAuthorization,
    answerAuthorization
} = require("../controllers/authorizationController");

// Rotas do app mobile: o cliente vê e responde os pedidos de teste remoto
router.get("/pendente", authenticateClient, getPendingAuthorization);
router.post("/:id/resposta", authenticateClient, answerAuthorization);

module.exports = router;
