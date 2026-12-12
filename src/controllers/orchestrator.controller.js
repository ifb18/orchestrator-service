const orchestratorService = require("../services/orchestrator.service");

function health(req, res) {
    res.status(200).json({
        status: "ok",
        service: "orchestrator-service"
    });
}

async function execute(req, res) {
    try {
        const result = await orchestratorService.runExecution();
        res.status(200).json(result);
    } catch (error) {
        console.error(error);

        if (error.status === 502 || error.status === 504) {
            return res.status(error.status).json({
                message: error.message
            });
        }

        res.status(500).json({
            message: "Internal server error"
        });
    }
}

module.exports = {
    health,
    execute
};
