/**
 * Validates process.env against a Zod schema at startup and exits on invalid config.
 */
function loadConfig(schema, serviceName = "service") {
  const result = schema.safeParse(process.env);
  if (!result.success) {
    const errors = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("\n");
    console.error(`[${serviceName}] Invalid environment configuration:\n${errors}`);
    process.exit(1);
  }
  return result.data;
}

function splitList(value) {
  if (!value) return [];
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

module.exports = { loadConfig, splitList };
