# IRONCLAD — Security Before Execution

**IRONCLAD** is a deterministic `<5ms` runtime policy firewall that sits between an AI agent and its backend tools (`run_sql`, `send_email`, `http_request`, `issue_refund`). Instead of trusting a second LLM to check if an agent is behaving safely, IRONCLAD inspects every tool call mathematically before execution.

---

## Why I Built This
When an AI agent reads untrusted external data (like customer support emails or scraped web pages), an attacker can hide **indirect prompt injections** inside that text to trick the agent into dropping database tables, dumping another customer's records, or issuing unauthorized refunds. IRONCLAD enforces hard, deterministic rules out-of-band from the LLM's context window.

---

## How Each Layer Works (Revision & Architecture Map)

1. **Strict Schema Gate (`backend/app/schemas.py`)**
   - Uses Pydantic v2 with `extra="forbid"` and `strict=True` so unexpected fields or wrong data types are rejected at the HTTP boundary (`422 Unprocessable Entity`).
2. **SQL AST Inspector (`backend/app/guards/sql_guard.py`)**
   - Uses `sqlglot` to parse raw SQL strings into an Abstract Syntax Tree (AST) instead of fragile regex filters.
   - Blocks stacked queries (`;`), non-`SELECT` mutations (`DROP`, `DELETE`, `UPDATE`, `INSERT`), nested `OR` boolean bypasses (`OR 1=1`), and any `SELECT` or subquery missing `WHERE tenant_id = '<context.tenant_id>'`.
3. **Egress & Financial Spend Guard (`backend/app/guards/egress_guard.py`)**
   - Restricts `send_email` and `http_request` calls to explicit allowlisted domains (`@company.com`) to stop data exfiltration.
   - Auto-approves refunds `<= ₹500` and halts any refund `> ₹500` as `PENDING_HUMAN_APPROVAL`.
4. **Tamper-Proof Human Sign-Off (`backend/app/crypto.py` & `backend/app/main.py`)**
   - Mints an `HMAC-SHA256` signed approval token bound to the exact refund payload and verifies it in constant time (`hmac.compare_digest`) to stop timing attacks.
   - Tracks token status (`PENDING` → `APPROVED`/`REJECTED`) in the database so a valid approval link can never be replayed twice.
5. **Async Audit Telemetry & PII Redaction (`backend/app/security/redactor.py`)**
   - Offloads database logging to FastAPI `BackgroundTasks` so disk I/O never slows down the `<5ms` decision path.
   - Scrubs emails, phone numbers, and API keys (`sk-...`, `ghp_...`, `AKIA...`) with regex before persisting logs.
6. **Container & CI/CD Hardening (`backend/Dockerfile`, `docker-compose.yml`, `.github/workflows/security-ci.yml`)**
   - Multi-stage slim Linux container running as non-root `USER appuser` with a `read_only` filesystem.
   - Automated GitHub Actions pipeline running `bandit` SAST static scanning and 10 adversarial `pytest` simulations on every push.

---

## Local Setup & Verification

```bash
# 1. Run the 10-case adversarial & replay test suite
cd backend
pytest -v

# 2. Start the FastAPI Policy Engine
uvicorn app.main:app --reload --port 8000

# 3. Start the Control Plane UI (in a second terminal)
cd frontend
npm run dev
```

## Live Verification & Latency Benchmark

```bash
# Measure p50 and p95 policy engine latency against your deployed Render endpoint
IRONCLAD_URL="https://onrender.com" python examples/benchmark_firewall.py
```