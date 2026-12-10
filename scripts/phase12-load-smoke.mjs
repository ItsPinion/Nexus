const base = process.env.PHASE12_API_URL ?? "http://127.0.0.1:3000";
const concurrency = Number(process.env.PHASE12_CONCURRENCY ?? 10);
const requestsPerWorker = Number(process.env.PHASE12_REQUESTS_PER_WORKER ?? 20);
const p95LimitMs = Number(process.env.PHASE12_P95_LIMIT_MS ?? 1_000);

if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 50) {
  throw new Error("PHASE12_CONCURRENCY must be an integer between 1 and 50.");
}
if (
  !Number.isInteger(requestsPerWorker) ||
  requestsPerWorker < 1 ||
  requestsPerWorker > 500
) {
  throw new Error(
    "PHASE12_REQUESTS_PER_WORKER must be an integer between 1 and 500.",
  );
}

async function exercise(path) {
  const samples = [];
  const failures = [];
  let successes = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async (_, worker) => {
      for (let index = 0; index < requestsPerWorker; index += 1) {
        const started = performance.now();
        try {
          const response = await fetch(`${base}${path}`, {
            headers: { accept: "application/json" },
          });
          const elapsed = performance.now() - started;
          samples.push(elapsed);
          if (response.ok) successes += 1;
          else
            failures.push(
              `${path} worker=${worker} request=${index} status=${response.status}`,
            );
          await response.arrayBuffer();
        } catch (error) {
          failures.push(
            `${path} worker=${worker} request=${index} error=${error instanceof Error ? error.message : "unknown"}`,
          );
        }
      }
    }),
  );
  samples.sort((a, b) => a - b);
  const percentile = (fraction) =>
    samples[
      Math.min(samples.length - 1, Math.ceil(samples.length * fraction) - 1)
    ] ?? 0;
  const result = {
    path,
    requests: concurrency * requestsPerWorker,
    successes,
    failures: failures.length,
    p50Ms: Number(percentile(0.5).toFixed(1)),
    p95Ms: Number(percentile(0.95).toFixed(1)),
    maxMs: Number((samples.at(-1) ?? 0).toFixed(1)),
  };
  console.log(JSON.stringify(result));
  if (failures.length) console.error(failures.slice(0, 10).join("\n"));
  if (failures.length || result.p95Ms > p95LimitMs) {
    throw new Error(
      `${path} failed reliability threshold: p95 ${result.p95Ms}ms; limit ${p95LimitMs}ms.`,
    );
  }
}

await exercise("/health");
await exercise("/health/ready");
console.log(
  `PASS: ${concurrency * requestsPerWorker * 2} HTTP requests at concurrency ${concurrency}; zero failures; p95 <= ${p95LimitMs}ms per endpoint.`,
);
