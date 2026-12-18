/**
 * Creates a drain step that marks readiness false and waits before closing servers.
 */
function readinessDrainStep(markShuttingDown, delayMs = 0) {
  return {
    name: "readiness drain",
    fn: async () => {
      if (typeof markShuttingDown === "function") {
        markShuttingDown();
      }
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    },
  };
}

/**
 * Gracefully closes an HTTP server and any idle keep-alive connections.
 */
function closeHttpServer(server, logger) {
  return new Promise((resolve, reject) => {
    if (!server || !server.listening) {
      return resolve();
    }
    server.close((err) => {
      if (err) return reject(err);
      logger?.info("HTTP server closed");
      resolve();
    });
    if (typeof server.closeIdleConnections === "function") {
      server.closeIdleConnections();
    }
  });
}

/**
 * Runs ordered shutdown steps on SIGTERM / SIGINT with a hard exit timeout.
 */
function installGracefulShutdown({ logger, steps = [], timeoutMs = 15000 }) {
  let inProgress = false;

  const shutdown = async (signal) => {
    if (inProgress) return;
    inProgress = true;
    logger?.info(`Received ${signal}, starting graceful shutdown...`);

    const timer = setTimeout(() => {
      logger?.error("Graceful shutdown timed out; forcing exit");
      process.exit(1);
    }, timeoutMs);
    timer.unref();

    let failed = false;
    for (const step of steps) {
      try {
        await step.fn();
        logger?.info(`Shutdown step complete: ${step.name}`);
      } catch (err) {
        failed = true;
        logger?.error(`Shutdown step failed: ${step.name}`, { err });
      }
    }

    clearTimeout(timer);
    process.exit(failed ? 1 : 0);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

module.exports = {
  readinessDrainStep,
  closeHttpServer,
  installGracefulShutdown,
};
