# BriefReady — Evidence-Grounded Project Brief Reviewer

**Team AI Troops** · HackTheFuture Round 2: The Build  
*Amrita Vishwa Vidyapeetham, Coimbatore*

> Turn vague client emails and chat messages into verified, sign-off-ready project briefs in under 60 seconds — **zero login, zero database, zero integrations.**

---

## Team Members & Roles

| Name | Roll Number | Role | Contact |
| :--- | :--- | :--- | :--- |
| **Gayathri Vaishnav** | CB.SC.U4AIE24337 | Team Lead, Backend & Evidence Checks | gayathripv031@gmail.com |
| **Prakhar Goyal** | CB.SC.U4AIE24366 | AI Extraction & Benchmark Lead | prakharg2412@gmail.com |
| **Both** | — | Frontend, UX & Interviews Lead | — |

---

## Architecture Overview

```mermaid
flowchart LR
    U["User / Judge Browser<br/>(No Login Required)"] --> FE["React + Vite + Tailwind<br/>(Dual-Pane Editorial UI)"]
    FE -- "POST /api/analyze" --> BE["FastAPI Backend<br/>(Stateless, Open CORS)"]
    BE --> EX["Extractor Engine<br/>(OpenAI / Gemini JSON Mode<br/>+ XML Prompt-Injection Guard)"]
    BE -. "No key / Rate limit" .-> FB["Deterministic Rule-Based<br/>Fallback Extractor"]
    EX --> GATE["Deterministic Evidence Gate<br/>(verifier.py)"]
    FB --> GATE
    GATE --> R["Verified Draft Brief<br/>• Confirmed (exact quote)<br/>• Unclear / Tentative<br/>• Missing (To be confirmed)<br/>• A/B/C Questions & Checklist"]
    FE -- "POST /api/apply-reply" --> RP["Client Reply Loop &<br/>Contradiction Detector<br/>(reply_parser.py)"]
    RP --> FE
```

```
flowchart LR
    A["User / Judge Browser<br/>(No Login Required)"]
    B["React + Vite + Tailwind<br/>(Dual-Pane Editorial UI)"]
    C["FastAPI Backend<br/>(Stateless, Open CORS)"]
    D["Extractor Engine<br/>(OpenAI / Gemini JSON Mode<br/>+ XML Prompt-Injection Guard)"]
    E["Deterministic Rule-Based<br/>Fallback Extractor"]
    F["Deterministic Evidence Gate<br/>(verifier.py)"]
    G["Verified Draft Brief<br/><br/>• Confirmed (exact quote)<br/>• Unclear / Tentative<br/>• Missing (To be confirmed)<br/>• A/B/C Questions<br/>• Checklist"]

    H["Client Reply Loop &<br/>Contradiction Detector<br/>(reply_parser.py)"]

    A --> B

    B -->|"POST /api/analyze"| C
    C --> D
    C -.->|"No key / Rate limit"| E

    D --> F
    E --> F
    F --> G

    B -->|"POST /api/apply-reply"| H
    H -->|"Updated draft / contradictions"| B

    style A fill:#1e293b,stroke:#94a3b8,color:#fff
    style B fill:#1e293b,stroke:#60a5fa,color:#fff
    style C fill:#1e293b,stroke:#60a5fa,color:#fff
    style D fill:#1e293b,stroke:#a78bfa,color:#fff
    style E fill:#1e293b,stroke:#f59e0b,color:#fff
    style F fill:#1e293b,stroke:#22c55e,color:#fff
    style G fill:#14532d,stroke:#22c55e,color:#fff
    style H fill:#1e293b,stroke:#f59e0b,color:#fff
---

## Completed Features

1. **Zero-Login Dual-Pane Workflow (<60s):** Paste any vague client message or click one of 3 sample requests (`Modern Website`, `Simple Mobile App`, `Messy E-Commerce`).
2. **Locked Source View with Interactive Highlight Sync:** Clicking any item on the right highlights and scrolls to its exact supporting quote in the left pane (green for Confirmed, amber for Unclear, dashed crimson for exclusions); clicking a highlight on the left selects the card on the right.
3. **Three-Way Classification + Full Inline Editing:** Every extracted item (`Confirmed`, `Unclear`, `Missing`), executive summary, and checklist row is editable in place.
4. **Deterministic Evidence Gate (`backend/verifier.py`):**
   - Verifies every cited quote exists verbatim (case-insensitive substring match) in the source text. Non-existent quotes are automatically downgraded from `Confirmed` to `Missing / Needs Verification`.
   - Rule-based **negation checks** (`"no login needed"`, `"without payment gateway"`, `"skip dark mode"`) mark exclusions explicitly instead of treating them as required scope.
   - Rule-based **tentative checks** (`"maybe"`, `"later"`, `"if possible"`, `"nice to have"`, `"phase 2"`) prevent optional ideas from ever becoming `Confirmed` required scope.
   - Vague-term guard prevents subjective adjectives (`"modern"`, `"simple"`, `"quickly"`, `"ASAP"`, `"clean"`) from passing as Confirmed specs.
5. **"Which did you mean?" Choice-Based Clarification:** Generates 2–3 plausible A/B/C interpretations for vague/missing phrases. Displays the top 4 prioritised questions by default and collapses the rest inside a **"More questions"** accordion.
6. **Client Reply Loop & Contradiction Review (`backend/reply_parser.py`):** Parses replies such as `"1B, 2A, actually we do need user login"`, saves **full structured evidence** (`Original Question + Chosen Option Text + Client's Reply` — never just a bare letter `"B"`), and flags scope contradictions side-by-side.
7. **Deliverables Checklist & One-Click Copy:** Auto-generated strictly from confirmed items (with `Website`, `App`, `Design`, `Content` templates), keeping unresolved items strictly labeled `To be confirmed`. Separate **Copy Draft Brief** and **Copy Prioritised Questions** buttons with toast confirmation.
8. **Privacy & Prompt-Injection Hygiene:** Stateless backend (no database), XML `<client_request>` delimiter isolation inside the LLM prompt, and visible privacy notice in the input helper and footer.
9. **20-Request Benchmark Harness (`/benchmark`):** 12 `tuning` + 8 `held_out` hand-labeled requests comparing BriefReady against a Plain LLM baseline on False-Confirmed counts.

---

## Changes from Round 1 Plan

- **Added rock-solid deterministic fallback extractor:** Ensures judging demos never break if `LLM_API_KEY` is missing, expired, or rate-limited.
- **Upgraded highlight sync to bidirectional:** Clicking a quote in the Locked Source View now also scrolls/focuses the matching brief item card on the right.
- **Expanded contradiction review controls:** Added one-click resolution buttons (`Accept Reply Change`, `Keep Original Scope`, `Mark To be confirmed`) right inside the conflict card.
- **Separated benchmark splits cleanly:** Added explicit `tuning` (12) and `held_out` (8) splits in `benchmark/test_cases.json` plus a dual comparison showing both *Baseline + Evidence Gate* and *BriefReady Full Pipeline*.

---

## API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Health check, LLM key configuration status, stateless notice |
| `POST` | `/api/analyze` | Extract draft brief + run Deterministic Evidence Gate |
| `POST` | `/api/apply-reply` | Parse client reply (e.g., `1B, 2A, actually...`), record full evidence, flag contradictions |
| `POST` | `/api/checklist` | Regenerate deliverables checklist for `Website` / `App` / `Design` / `Content` |

---

## Local Setup (Windows PowerShell)

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env   # Optional: add LLM_API_KEY (OpenAI or Gemini)
uvicorn main:app --reload --port 8000
```

API docs available at `http://127.0.0.1:8000/docs`.

### 2. Frontend (React + Vite + Tailwind)

Open a second PowerShell terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite automatically proxies `/api` and `/health` to `http://127.0.0.1:8000`.

### 3. Run Unit Tests & 20-Request Benchmark

```powershell
# Backend unit tests
pytest backend/tests/test_verifier.py -v

# 20-request benchmark (offline fallback vs Plain LLM baseline)
python benchmark/run_eval.py

# Optional: benchmark with live LLM_API_KEY
python benchmark/run_eval.py --live-llm
```

### Verified Benchmark Results (Offline Deterministic Fallback + Evidence Gate)

| Split | Cases | Plain LLM Baseline (No Gate) | Baseline + Evidence Gate | BriefReady Full Pipeline | Negations Caught |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `tuning` | 12 | 32 | 0 | 0 | 9/9 |
| `held_out` | 8 | 21 | 0 | 0 | 8/8 |
| **Total** | **20** | **53** | **0** | **0** | **17/17** |

> All **8/8** unit tests in `backend/tests/test_verifier.py` pass (`0.33s`), and `frontend` builds cleanly with `npm run build` (`vite build`, zero errors).

---

## Free 1-Click Deployment

### Backend → Render (or Railway)
1. Push this repository to GitHub.
2. On [Render](https://render.com), choose **New → Blueprint** and select the repo (uses `render.yaml` + `backend/Dockerfile`).
3. Optionally set `LLM_API_KEY` (leave blank to run the deterministic fallback extractor).
4. Copy the live backend URL (e.g., `https://briefready-api.onrender.com`).

### Frontend → Vercel (or Netlify)
1. On [Vercel](https://vercel.com), import the repo with **Root Directory** = `frontend` (`frontend/vercel.json` is pre-configured).
2. Add environment variable: `VITE_API_BASE_URL=https://briefready-api.onrender.com` (no trailing slash).
3. Deploy and share the URL — judges can test immediately with zero sign-in.

---

## Disclosure of AI / LLM Tools Used

- **Runtime Extraction (optional):** OpenAI (`gpt-4o-mini`) or Google Gemini (`gemini-2.0-flash`) via `LLM_API_KEY` in strict JSON mode with `<client_request>` XML delimiter tags. Always paired with our deterministic Python Evidence Gate (`backend/verifier.py`).
- **Development Assistance:** Antigravity AI coding assistant was used to accelerate scaffolding, UI styling, unit test authoring, and documentation; all architecture choices, evidence rules, benchmark labels, and verification runs were reviewed and validated by Team AI Troops.

---

## 3 Meaningful Round 3 Improvements

1. **Multi-Turn Revision Diff & Exportable Sign-Off PDF:** Track every brief version across multiple client replies with side-by-side redline diffs and export a clean client-sign-off PDF embedding exact quotes and timestamps.
2. **Domain-Specific Ambiguity Playbooks & Custom Teams Rubrics:** Add selectable packs for Freelance Dev, Agency Design, Marketing, and Research Grants so `"Which did you mean?"` questions and missing-item checklists reflect real industry risks.
3. **Expanded Real-World Evaluation Suite + Span-Level Fuzz Checks:** Grow the benchmark from 20 synthetic/interview-inspired requests to 100+ anonymized real client threads, adding fuzzy quote-drift metrics and cross-sentence coreference checks for subtle contradictions (e.g., conflicting delivery dates or budgets).

---

## Repository Structure

```
briefready/
├── backend/
│   ├── main.py              # FastAPI app, routes, CORS
│   ├── schemas.py           # Pydantic v2 models
│   ├── verifier.py          # Deterministic Evidence Gate
│   ├── extractor.py         # OpenAI/Gemini + deterministic fallback + checklist
│   ├── reply_parser.py      # Client reply parser & contradiction detector
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── .env.example
│   └── tests/
│       └── test_verifier.py # Unit tests for evidence gate & contradictions
├── frontend/
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/
│   │   │   ├── SourcePane.jsx
│   │   │   ├── BriefItemCard.jsx
│   │   │   ├── ClarificationSection.jsx
│   │   │   ├── ClientReplyPanel.jsx
│   │   │   └── DeliverablesChecklist.jsx
│   │   ├── data/samples.js
│   │   ├── utils/formatCopy.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   ├── vercel.json
│   └── netlify.toml
├── benchmark/
│   ├── test_cases.json      # 20 labeled cases (12 tuning / 8 held_out)
│   └── run_eval.py          # Baseline vs BriefReady evaluator
├── render.yaml
├── .gitignore
└── README.md
```
