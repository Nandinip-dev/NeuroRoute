# NeuroRoute: AI that thinks before it computes

**SNH'26 · Challenge 02SNH-AI-02 · Adaptive AI inference**

NeuroRoute is an adaptive inference engine. For every request it estimates how hard the question is,
plans its own execution graph (which model, whether to query the database, retrieve documents, run a tool
or call a checker), measures how confident it is in the answer, and escalates to a bigger model only when
the confidence check says it has to, all inside a cost, token and time budget.

To show it doing real work, it runs underneath **SpectoV HR**, a full HR management system (employees,
leave, payroll, recruitment, documents and more). Every AI feature in the HR system, from the HR Assistant
to CV screening, goes through NeuroRoute, and every request can be replayed step by step.

[![Watch the pitch video](docs/media/pitch-thumbnail.png)](docs/media/neuroroute-pitch.mp4)

▶ **[Watch the 5-minute pitch video](docs/media/neuroroute-pitch.mp4)** (MP4, 10 MB)

## Result on real models

Measured on Nebius Token Factory with real models, on **241 held-out test questions** that were never used
for training or tuning, against a fixed pipeline that sends every question to the largest model with
retrieval and a checker:

| | Fixed pipeline | NeuroRoute | Change |
|---|---|---|---|
| Cost per question | $0.00565 | $0.00220 | **−61%** (95% CI −68% to −54%) |
| Median latency | 5.5 s | 2.4 s | **−56%** |
| p95 latency | 23.6 s | 14.7 s | −38% |
| Tokens per question | 2,562 | 2,104 | −18% |
| Task success | 63.1% | 61.0% | −2.1 pts (95% CI −7.5 to +3.3, not significant) |
| Escalated to a bigger model | never | 27.8% of questions | |

In short: about the same quality for well under half the cost and time. Full report:
[`benchmark/results/20261205-093526-real/report.md`](benchmark/results/20261205-093526-real/report.md).

**Read these numbers with the caveats.** The quality interval includes zero, so we claim parity, not a win.
The run was re-graded with grader v2 (unicode dashes, number words, unfenced code), applied identically to
both pipelines; it changed 14 grades, and before it the gap was −7.1 points (CI −12.9 to −1.7). A
later, smaller re-check on 60 validation questions gave −48% cost with −6.7 points of task success
(CI −13.3 to −1.7), and the department-desk benchmark (73 questions) shows a larger quality gap; both are
listed under [Limitations](#limitations).

![Mission Control: replay of all 241 benchmark questions on real models](docs/img/hr/mission_control.png)

## How the challenge requirements map to the build

| Requirement | What NeuroRoute does | Where to see it |
|---|---|---|
| **3+ models** | Five real models in distinct roles: small Qwen3-30B-A3B, medium gpt-oss-120b, large DeepSeek-V4-Pro, checker GLM-5.3 (a different family, so it does not grade its own work), and Gemma-3-27B for images | [`config/models.yaml`](config/models.yaml), Mission Control |
| **Complexity estimation** | A 0–1 score from nine weighted features (reasoning, multi-hop, aggregation, temporal, domain, ambiguity, tools, length, task type), with the top drivers shown for every request | [`core/complexity.py`](backend/app/core/complexity.py) |
| **Dynamic model and tool graph** | The planner builds a different DAG per request: SQL, retrieval, calculator, code execution and vision nodes only when the question needs them, run in parallel where possible. Every node and every skipped step carries a reason | [`core/planner.py`](backend/app/core/planner.py), [`core/graph_executor.py`](backend/app/core/graph_executor.py) |
| **Confidence estimation** | Weighted signals: checker verdict, deterministic checks, evidence support, retrieval relevance, policy, tier prior, and the model's self-report at half weight. A failed check caps confidence at 0.45; isotonic calibration on the train split | [`core/confidence.py`](backend/app/core/confidence.py) |
| **Automatic escalation and termination** | High confidence: stop and answer. Middle: verify once with the checker. Low: escalate to the next tier, never reusing a model, up to `NR_MAX_ESCALATIONS`, and only if the budget allows | [`core/escalation.py`](backend/app/core/escalation.py), NeuroRoute live |
| **Cost and latency tracking** | Every request, model call and tool call is stored with tokens, USD cost (from Nebius list prices) and latency, plus the full graph. A budget tracker keeps 15% in reserve for the final step | `/api/traces`, `/api/metrics`, AI Intelligence page |
| **Measurable gain over a fixed pipeline** | Paired benchmark on a held-out split with bootstrap confidence intervals, plus a fixed run next to each live request | [`benchmark/results/`](benchmark/results/), the table above |

## How one request flows

```
question ─► classify ─► complexity ─► planner ─► execution graph (built per request) ─► answer
                                        │            │
                                        │            ├─ SQL ────────┐   (parallel when both are needed)
                                        │            ├─ retrieve ───┤
                                        │            ├─ tool (calculator / code / vision)
                                        │            ├─ model: small │ medium │ large
                                        │            ├─ confidence ─► accept │ verify │ escalate
                                        │            │      (verify and escalate nodes are added at runtime)
                                        │            └─ final: best candidate, citations, sample-data note
                                        └─ budget tracker: USD, tokens and time per request
```

A leave-balance lookup goes to the small model with a database query and no checker, and stops there.
A multi-step policy calculation starts higher, gets checked, and climbs to the large model if the check
fails. The fixed pipeline pays for the large model and the checker on every question.

![NeuroRoute live: one HR Assistant request escalating small → medium → large](docs/img/hr/ai_neuroroute_live.png)

## The product: SpectoV HR

SpectoV HR is the application judges can click through. It has 14 modules (employees, recruitment,
onboarding and exits, attendance, leave, deterministic payroll, performance, learning, documents,
announcements, reports, settings), seven roles enforced on the server, an audit log, and full isolation
between organisations.

NeuroRoute powers its AI features:

- **HR Assistant** that answers from the employee's own records and the company policies, with citations
  (and voice input)
- **CV extraction and skills matching** with suggested interview questions (hiring decisions stay human)
- **Appraisal preparation**, **workforce forecasts**, **letter drafting** (as PDF) and **certificate reading**
- **Find expertise** search across the organisation

AI output is advisory. Code computes the facts (payroll, scores, forecasts) and NeuroRoute only puts them
into words; it never approves payroll and never sees data the asking person is not allowed to see.

![SpectoV HR admin dashboard](docs/img/hr/hr_admin_dashboard.png)

## Try it

Requires Python 3.11+ and Node 20+.

```bash
cp .env.example .env     # add NEBIUS_API_KEY for real models; leave it empty for simulated mode
make install             # Python virtualenv with backend dependencies
make frontend            # builds the web app
make run                 # http://localhost:8000 (first start creates the HR database and sample data)
```

Or with Docker: set `HR_DB_PASSWORD` in `.env`, then `docker compose up --build`.

Sign in as **`admin@spectov.example`** (password `SpectoV-demo-2026`; the sign-in page also lists every
demo account and signs in with one click). Then open:

| Page | What it shows |
|---|---|
| **NeuroRoute live** (`/#/neuroroute`) | Each AI request replayed as an animation: complexity, model chosen, confidence check, escalation, answer. A cost-cap slider re-routes the question, and a fixed run sits beside it for comparison |
| **Mission Control** (`/#/mission`) | All 241 benchmark questions replayed on real models, with the running spend of both pipelines and the questions where escalation caught a wrong answer |
| **HR Assistant** | Ask "How many leave days do I have?" or a policy question, then look at its route in NeuroRoute live |
| **AI Intelligence** | Cost, latency, routing mix and confidence across every request, with links to the engine console (`/#how`) |

<details>
<summary>All demo accounts</summary>

| Account | Role |
|---|---|
| `superadmin@spectov.example` | Super Admin (platform) |
| `admin@spectov.example` | Company Admin |
| `hr.admin@spectov.example` | HR Admin (salary and personal data) |
| `hr.exec@spectov.example` | HR Executive (no salary access) |
| `manager@spectov.example` | Department Manager |
| `payroll@spectov.example` / `finance@spectov.example` | Payroll Manager (prepares) / Finance Manager (approves) |
| `employee@spectov.example` | Employee |
| `admin@northwind.example` | Company Admin of a second organisation, for isolation checks |

Set `HR_DEMO_PASSWORD` (or `HR_SHOW_DEMO_ACCOUNTS=false`) before exposing the app outside your team.
</details>

## Real and simulated modes

NeuroRoute is honest about which mode it is in:

- **Real mode** (`NEUROROUTE_MODE=real` with `NEBIUS_API_KEY` and model ids in `.env`): every model call goes
  to Nebius Token Factory and costs come from actual token usage. Check your setup with `make check-nebius`.
- **Simulated mode** (no key, or `NEUROROUTE_MODE=mock`): a capability simulator stands in for the models so
  the app runs offline. The routing, budgets and scoring are the real code, but answers, tokens and latencies
  are simulated, and the UI and every result are labelled **SIMULATED**. If real mode is requested but a key
  or model id is missing, it falls back to simulated mode and says why in `/api/health`.

The benchmark numbers in this README are from real mode. Pages that replay stored runs say which run and
mode they come from.

## Reproduce the benchmark

```bash
make real          # key check + real benchmark (120-question sample) + desk benchmark; capped by NR_BENCH_MAX_USD
make bench-real    # real models only, capped by NR_BENCH_MAX_USD
make bench         # simulated models, full test split, fixed vs adaptive + ablations
make desks         # department desk benchmark
make test          # backend test suite (engine + HR)
```

The 241-question run above cost $1.89 in total. Questions are split into train, validation and test by
`sha256(id) % 100`; only train and validation are used for tuning. Results go to
`benchmark/results/<run>/` with a report, `summary.json` and charts.

## Limitations

We would rather you read these here than find them yourself:

- **Quality parity is not proven beyond noise.** On the 241-question test the gap is −2.1 points with an
  interval from −7.5 to +3.3. The 60-question validation re-check showed a significant −6.7 points.
- **Department desks lose quality.** On 73 desk questions answered as five personas, NeuroRoute reached
  62% task success against 90% for the fixed pipeline (the biggest drop is on policy questions),
  at a third of the cost. Access control held: zero data leaks in both pipelines
  ([report](benchmark/results/desks-heldout2-20261205-105123-real/report.md)).
- **Escalation is not cheap yet.** About half of escalations happen when the first answer was already right,
  and confidence calibration (ECE 0.17) is worse than the fixed pipeline's (0.12) on the test run.
- **The real runs use hand-set routing rules.** The learned router and tuned thresholds were fitted on the
  simulator and are never applied to real models (`config/tuned/` is per mode).
- **Sample data.** Every person, salary and document in SpectoV HR is fictional and labelled
  `MOCK_SYNTHETIC`; answers that use it say so.
- **HR system gaps:** no SSO/MFA, email delivery or encryption at rest yet; reports, performance, learning and
  personal-data tools are partial. See the [status table](docs/05_hrms_architecture.md#6-status).

## Tech stack

FastAPI · custom async DAG executor · SQLAlchemy (SQLite, PostgreSQL + Alembic for HR) · hybrid RAG
(dense embeddings + BM25 + exact-ID boost, FAISS) · guarded text-to-SQL (SELECT-only, read-only) · React +
Vite + Tailwind · Nebius Token Factory (OpenAI-compatible) · Docker.

<details>
<summary>API</summary>

| Method | Path | What |
|---|---|---|
| GET | `/api/health` | status, requested vs actual provider mode, fallback reasons |
| GET | `/api/config` | model roles, prices, budgets, thresholds in force and their source (never the key) |
| POST | `/api/query` | `{"query": "...", "mode": "adaptive"\|"fixed", "budget": {...}}` |
| GET | `/api/traces`, `/api/traces/{id}` | stored requests with graph, model calls and tool calls |
| GET | `/api/metrics`, `/api/metrics/summary` | live analytics |
| GET | `/api/benchmark/latest`, `/api/benchmark/{run}/report` | benchmark results |
| GET/POST | `/api/desks/...` | department desks, see [desks](docs/04_department_desks.md) |

Interactive API docs are at `/docs` when the server runs.
</details>

<details>
<summary>Repository layout</summary>

```
backend/app/core/        classifier, complexity, planner, graph executor, confidence, escalation, budget
backend/app/models/      Nebius adapter, simulator, model registry
backend/app/rag/         hybrid retrieval
backend/app/hrms/        SpectoV HR: models, roles and permissions, payroll engine, AI gateway, API
backend/tests/           pytest suite
frontend/                React app (HR system, NeuroRoute live, Mission Control, engine console)
config/                  models.yaml, routing.yaml, simulator profiles, tuned/ per mode
data/spectov/            sample company dataset and knowledge base
benchmark/               questions and results/<run>/ reports and charts
scripts/                 check_nebius, train_and_calibrate, run_benchmark, real_run.sh
docs/                    architecture, results, HR system, demo script
```
</details>

## Documentation

- [Engine architecture as built](docs/02_architecture_as_built.md)
- [SpectoV HR architecture, security and status](docs/05_hrms_architecture.md)
- [Department desks](docs/04_department_desks.md)
- [Phase 1 design](docs/01_phase1_architecture.md) · [Dataset card](docs/spectov_dataset.md) ·
  [Demo script](docs/06_demo_script.md) · [Engineering review](docs/reviews/2026-12-04_engineering_review.md)
