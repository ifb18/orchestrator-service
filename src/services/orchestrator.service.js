const { randomUUID } = require("crypto");

const ACQUISITION_URL = process.env.ACQUISITION_URL || "http://acquisition-service:3001/samples";
const PREDICTION_URL = process.env.PREDICTION_URL || "http://prediction-service:3002/predictions";
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 15000);

async function postJson(url, body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: controller.signal
        });

        if (!response.ok) {
            const error = new Error(`Upstream error ${response.status} from ${url}`);
            error.status = 502;
            throw error;
        }

        return await response.json();
    } catch (error) {
        if (error.name === "AbortError") {
            const timeoutError = new Error(`Gateway Timeout calling ${url}`);
            timeoutError.status = 504;
            throw timeoutError;
        }
        if (error.status) {
            throw error;
        }
        const gatewayError = new Error(`Bad Gateway calling ${url}: ${error.message}`);
        gatewayError.status = 502;
        throw gatewayError;
    } finally {
        clearTimeout(timer);
    }
}

async function runExecution() {
    const correlationId = randomUUID();

    const sample = await postJson(ACQUISITION_URL, {});
    const { dataId, features, featureCount } = sample || {};

    if (
        typeof dataId !== "string" || !dataId.trim() ||
        !Array.isArray(features) || features.length === 0 ||
        !features.every(Number.isFinite) ||
        (featureCount !== undefined && featureCount !== features.length)
    ) {
        const error = new Error(
            "Respuesta inválida del servicio de adquisición"
        );
        error.status = 502;
        throw error;
    }

    const predictionResult = await postJson(PREDICTION_URL, {
        features,
        meta: {
            dataId,
            source: "orchestrator",
            correlationId
        }
    });

    if (!Number.isFinite(predictionResult?.prediction)) {
        const error = new Error(
            "Respuesta inválida del servicio de predicción"
        );
        error.status = 502;
        throw error;
    }

    return {
        dataId,
        predictionId: predictionResult.predictionId || null,
        prediction: predictionResult.prediction,
        timestamp: predictionResult.timestamp || new Date().toISOString()
    };
}

module.exports = {
    runExecution
};
