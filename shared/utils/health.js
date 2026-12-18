/**
 * Registers /health, /livez (liveness) and /readyz (readiness with dependency checks).
 */
function registerHealthRoutes({
  app,
  service,
  checks = {},
  isShuttingDown = () => false,
}) {
  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok", message: "ok", service });
  });

  app.get("/livez", (req, res) => {
    res.status(200).json({ status: "ok", service });
  });

  app.get("/readyz", async (req, res) => {
    if (isShuttingDown()) {
      return res.status(503).json({
        status: "shutting_down",
        service,
      });
    }

    const checkResults = {};
    let allHealthy = true;

    for (const [name, checkFn] of Object.entries(checks)) {
      try {
        const result = await checkFn();
        if (result === false) {
          allHealthy = false;
          checkResults[name] = { ok: false };
        } else {
          checkResults[name] = { ok: true };
        }
      } catch (err) {
        allHealthy = false;
        checkResults[name] = { ok: false, error: err.message };
      }
    }

    return res.status(allHealthy ? 200 : 503).json({
      status: allHealthy ? "ready" : "not_ready",
      service,
      checks: checkResults,
    });
  });
}

module.exports = { registerHealthRoutes };
