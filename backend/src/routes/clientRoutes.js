const express = require("express");
const router  = express.Router();

const authenticate = require("../middlewares/auth");
const {
    getAllClients
} = require("../controllers/clientController");

router.get("/", authenticate, getAllClients);

module.exports = router;
