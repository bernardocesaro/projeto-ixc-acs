const express = require("express");
const router  = express.Router();

const authenticate       = require("../middlewares/auth");
const authenticateClient = require("../middlewares/clientAuth");
const {
    getAllTests,
    createTest
} = require("../controllers/testController");
const {
    createRemoteTest,
    getAllRemoteTests
} = require("../controllers/remoteTestController");

// Cada rota tem o seu middleware:
//   authenticate       -> operador do dashboard web (token do Firebase)
//   authenticateClient -> cliente do app mobile (JWT próprio)

// Teste remoto (operador). Fica ANTES de qualquer "/:id",
// senão o Express entende "remoto" como um id.
router.post("/remoto", authenticate, createRemoteTest);
router.get("/remoto", authenticate, getAllRemoteTests);

// Lista os testes do provedor (operador)
router.get("/", authenticate, getAllTests);

// Recebe o resultado de um teste vindo do app (cliente)
router.post("/", authenticateClient, createTest);

module.exports = router;
