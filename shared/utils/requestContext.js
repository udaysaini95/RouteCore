const { AsyncLocalStorage } = require("async_hooks");
const crypto = require("crypto");

const storage = new AsyncLocalStorage();

/**
 * Attaches a per-request ID / correlation ID to AsyncLocalStorage, req, and response headers.
 */
function requestContextMiddleware(req, res, next) {
  const requestId =
    req.headers["x-request-id"] ||
    req.headers["x-correlation-id"] ||
    crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader("x-request-id", requestId);
  res.setHeader("x-correlation-id", requestId);
  storage.run({ requestId, correlationId: requestId }, next);
}

function getRequestId() {
  return storage.getStore()?.requestId;
}

function getCorrelationId() {
  return storage.getStore()?.correlationId;
}

/**
 * Builds Kafka message headers carrying the active correlation/request ID if present.
 */
function kafkaHeaders() {
  const id = getRequestId() || getCorrelationId();
  return id ? { "x-request-id": id, "x-correlation-id": id } : {};
}

module.exports = {
  requestContextMiddleware,
  getRequestId,
  getCorrelationId,
  kafkaHeaders,
};
