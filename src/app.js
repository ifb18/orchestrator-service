const express = require("express");
const cors = require("cors");
const orchestratorRoutes = require("./routes/orchestrator.routes");

const app = express();

// Middleware para interpretar peticiones JSON
app.use(express.json());

app.use(cors());

// Registrar rutas
app.use("/", orchestratorRoutes);

module.exports = app;