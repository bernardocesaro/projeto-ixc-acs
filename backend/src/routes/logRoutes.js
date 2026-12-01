const express = require("express");
const router  = express.Router();

const authenticate = require("../middlewares/auth");
const {
    getAllLogs
} = require("../controllers/logController");

// Logs de auditoria (somente leitura)
router.get("/", authenticate, getAllLogs);

module.exports = router;
