const express = require("express");
const controller = require("../controllers/orchestrator.controller");

const router = express.Router();

router.get("/health", controller.health);

router.post("/executions", controller.execute);

module.exports = router;
