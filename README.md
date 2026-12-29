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

```mermaid
flowchart LR

    subgraph LEFT["LEFT PANE: LOCKED SOURCE VIEW"]
        direction TB
        A["Raw Paste + 3 Sample Buttons"]
        B["🟢 Green: Confirmed Quote"]
        C["🟠 Amber: Unclear / Tentative"]
        D["Dashed Crimson: Negation"]

        A --> B
        A --> C
        A --> D
    end

    SYNC["Interactive<br/>Highlight Sync"]

    subgraph RIGHT["RIGHT PANE: DRAFT BRIEF"]
        direction TB
        E["Confirmed / Unclear / Missing"]
        F["Inline Edit Every Field / Item"]
        G["Which Did You Mean?<br/>A / B / C"]
        H["Paste Client Reply<br/>+ Contradictions"]
        I["Deliverables Checklist<br/>+ Copy Buttons"]

        E --> F
        F --> G
        G --> H
        H --> I
    end

    B <-->|"Quote Sync"| SYNC
    C <-->|"Uncertainty Sync"| SYNC
    D <-->|"Negation Sync"| SYNC
    SYNC <-->|"Live Highlight Updates"| E

    style LEFT fill:#172554,stroke:#60a5fa,color:#ffffff
    style RIGHT fill:#172554,stroke:#60a5fa,color:#ffffff
    style SYNC fill:#312e81,stroke:#a78bfa,color:#ffffff
    style B fill:#14532d,stroke:#22c55e,color:#ffffff
    style C fill:#78350f,stroke:#f59e0b,color:#ffffff
    style D fill:#450a0a,stroke:#dc2626,stroke-dasharray:5 5,color:#ffffff
    style I fill:#14532d,stroke:#22c55e,color:#ffffff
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
