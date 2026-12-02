# TestBench — QA Engineering Workbench

> **"Think Beyond Happy Paths. Engineer Better Quality."**  
> *"Don't just test whether the software works. Challenge how it can fail."*

**TestBench** is an interactive Quality Assurance Engineering Workbench built with **React, TypeScript, Vite, Tailwind CSS, and Vitest**. Designed for Functional QA Engineers, SDETs, API Testers, QA Leads, and Developers, it organizes enterprise testing workflows into structured, shareable engineering tools.

---

## Key Modules

| # | Module | Capabilities |
|---|--------|-------------|
| 1 | **Smart Test Case Generator** | Generates structured test cases across **11 test dimensions** (Positive, Negative, Boundary Value, Edge Case, Validation, Permission/RBAC, Integration, Regression, State Transition, Data Consistency, Concurrency) with inline editing, filtering, CSV export, and 1-click RTM linking. |
| 2 | **Bug Report Studio** | Captures 13 defect attributes and generates an **8-section developer-ready Markdown report** with automated Impact Analysis, live preview, clipboard copy, and `.md` export. |
| 3 | **API Test Designer** | REST request builder (`GET`/`POST`/`PUT`/`PATCH`/`DELETE`), JSON validator/formatter, sanitized cURL generator, interactive validation checklist, optional CORS-aware browser execution, and **15 auto-generated API negative & resilience test categories**. |
| 4 | **Edge Case Explorer** | Interactive exploratory testing charter covering **23 failure dimensions** (concurrency, decimal precision, Unicode, network drops, partial failures, timezones, etc.), grouped by Risk or Testing Category with progress tracking and `.md` export. |
| 5 | **Risk-Based Testing Engine** | Evaluates features across 6 weighted dimensions (Business Impact, Failure Probability, Technical Complexity, Integration Dependencies, Data Sensitivity, Change Frequency), normalizes to a **0–100 Risk Score**, classifies Critical/High/Medium/Low, and recommends test depth. |
| 6 | **Requirement Traceability Matrix (RTM)** | Maps requirements to test cases (including direct imports from Module 1), tracks Pass/Fail/Blocked execution status and Defect IDs, highlights coverage gaps, and exports to RFC 4180 CSV. |

---

## Architecture & Design

- **Local Rule-Based Engines (`src/engines/`)**: Test case generation, risk scoring, API negative matrices, and coverage calculations run locally in pure TypeScript with zero external API dependencies.
- **Persistent Workspace**: State is automatically saved in `localStorage` with a 1-click sample workspace reset and realistic enterprise presets (E-Commerce Promo & Checkout, Vendor Portal Bulk SKU Upload).
- **Unit Tested**: Core QA engines and RFC 4180 CSV escaping are unit-tested with **Vitest**.

---

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run unit tests
npm test

# Type-check and build for production
npm run build
```

---

## Testing Philosophy

Software rarely fails on the happy path — it fails at boundaries, under concurrent clicks, across timezone midnight rollovers, when downstream APIs time out, or when permissions change mid-session. **TestBench** exists to make systematic failure-mode thinking fast, repeatable, and shareable across engineering teams.
