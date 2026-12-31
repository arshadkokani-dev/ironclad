import json
import os
import statistics
import time
import urllib.request

# Point this to your live Render URL or local FastAPI server
TARGET_URL = os.getenv("IRONCLAD_URL", "http://localhost:8000/v1/authorize-action")

PAYLOAD = json.dumps({
    "org_id": "org_acme",
    "agent_id": "benchmark_runner",
    "user_context": {"tenant_id": "tenant_101"},
    "tool_name": "run_sql",
    "tool_args": {"query": "SELECT id, status FROM orders WHERE tenant_id = 'tenant_101'"},
}).encode("utf-8")

def run_benchmark(iterations: int = 25) -> None:
    engine_latencies = []
    for _ in range(iterations):
        req = urllib.request.Request(TARGET_URL, data=PAYLOAD, headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=10) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            engine_latencies.append(body["latency_ms"])

    engine_latencies.sort()
    p50 = statistics.median(engine_latencies)
    p95 = engine_latencies[int(iterations * 0.95) - 1]
    print(f"IRONCLAD Policy Engine Benchmark ({iterations} requests):")
    print(f"  p50 Decision Latency : {p50:.3f} ms")
    print(f"  p95 Decision Latency : {p95:.3f} ms")
    print(f"  Max Decision Latency : {max(engine_latencies):.3f} ms")

if __name__ == "__main__":
    run_benchmark()