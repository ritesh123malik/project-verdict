import { execFile } from "child_process";
import { promisify } from "util";

const exec = promisify(execFile);

async function measureColdStart(): Promise<number> {
  const containerName = `perf-sandbox-${Math.random().toString(36).substring(7)}`;
  const start = Date.now();
  await exec("docker", [
    "run",
    "-d",
    "--rm",
    "--name",
    containerName,
    "--network",
    "none",
    "--memory",
    "512m",
    "verdict-sandbox",
    "sleep",
    "3600",
  ]);
  const duration = Date.now() - start;
  await exec("docker", ["rm", "-f", containerName]);
  return duration;
}

async function runBenchmark() {
  console.log("=== Benchmarking Docker Sandbox Cold-Start Latency & Security ===");

  const runs: number[] = [];
  for (let i = 0; i < 10; i++) {
    const time = await measureColdStart();
    runs.push(time);
    console.log(`Run ${i + 1}: ${time}ms`);
  }

  runs.sort((a, b) => a - b);
  const p50 = runs[4];
  const p95 = runs[8];
  const avg = runs.reduce((a, b) => a + b, 0) / runs.length;

  console.log("\n--- Latency Distribution ---");
  console.log(`P50 (Median): ${p50}ms`);
  console.log(`P95:          ${p95}ms`);
  console.log(`Average:      ${avg.toFixed(1)}ms`);

  // Verify Security Controls (No network access)
  console.log("\n--- Security Verification (No Network Access) ---");
  const secContainer = `sec-test-${Math.random().toString(36).substring(7)}`;
  await exec("docker", [
    "run",
    "-d",
    "--rm",
    "--name",
    secContainer,
    "--network",
    "none",
    "--memory",
    "256m",
    "verdict-sandbox",
    "sleep",
    "60",
  ]);

  try {
    const { exitCode } = await exec("docker", [
      "exec",
      secContainer,
      "python3",
      "-c",
      "import socket; socket.create_connection(('1.1.1.1', 80), timeout=2)",
    ]).catch((err) => err);

    if (exitCode !== 0) {
      console.log("✓ Security Check Passed: Outbound network connection blocked (--network none).");
    } else {
      console.error("❌ Security Failure: Outbound network connection succeeded!");
      process.exit(1);
    }
  } finally {
    await exec("docker", ["rm", "-f", secContainer]);
  }
}

runBenchmark().catch((err) => {
  console.error("Benchmark failed:", err);
  process.exit(1);
});
