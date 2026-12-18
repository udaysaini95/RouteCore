const { DLQ_MAX_RETRIES } = require("../constants/kafka-topics");

/**
 * Wraps a KafkaJS eachMessage handler with retries and Dead Letter Queue forwarding.
 */
function withDLQ(producer, dlqTopic, logger, handler, maxRetries = DLQ_MAX_RETRIES) {
  return async ({ topic, partition, message }) => {
    const rawValue = message.value ? message.value.toString() : "";
    let parsedValue;

    try {
      parsedValue = JSON.parse(rawValue);
    } catch (parseErr) {
      logger?.error(`Invalid JSON on ${topic}, routing directly to DLQ`, {
        partition,
        offset: message.offset,
        err: parseErr,
      });
      await sendToDLQ(producer, dlqTopic, topic, partition, message, rawValue, parseErr, logger);
      return;
    }

    let lastError;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await handler({ topic, partition, message, parsedValue });
        return;
      } catch (err) {
        lastError = err;
        logger?.warn(`Kafka handler attempt ${attempt}/${maxRetries} failed`, {
          topic,
          partition,
          offset: message.offset,
          error: err.message,
        });
        if (attempt < maxRetries) {
          await new Promise((resolve) => setTimeout(resolve, attempt * 500));
        }
      }
    }

    await sendToDLQ(producer, dlqTopic, topic, partition, message, parsedValue, lastError, logger);
  };
}

async function sendToDLQ(
  producer,
  dlqTopic,
  originalTopic,
  partition,
  message,
  payload,
  err,
  logger,
) {
  try {
    await producer.send({
      topic: dlqTopic,
      messages: [
        {
          key: message.key || `${originalTopic}-${message.offset}`,
          value: JSON.stringify({
            originalTopic,
            partition,
            offset: message.offset,
            payload,
            error: {
              name: err?.name,
              message: err?.message,
              stack: err?.stack,
            },
            failedAt: new Date().toISOString(),
          }),
        },
      ],
    });
    logger?.error(`Message sent to DLQ ${dlqTopic}`, {
      originalTopic,
      partition,
      offset: message.offset,
    });
  } catch (dlqErr) {
    logger?.error(`Failed to send message to DLQ ${dlqTopic}`, {
      originalTopic,
      err: dlqErr,
    });
    throw dlqErr;
  }
}

module.exports = { withDLQ };
