# BriefReady — AI-Powered Freelancer Project Assistant

**BriefReady** is a full-stack Next.js (App Router, React 18, TypeScript, Tailwind CSS) web application that helps freelancers turn raw client messages (WhatsApp, email, Slack, or attached files) into **quote-verified** requirements, tailored feature/tech/design recommendations, and editable, exportable project briefs.

---

## 1. Core Principles

1. **Strict Honesty / Quote-Backed Verification (`src/lib/verify.ts`)**
   - Every **Confirmed** and **Unclear** item is verified word-for-word against the client's original request.
   - Catalogue recommendations from the Excel datasets are **always labeled `Suggestion`** and never auto-promoted to `Confirmed`.
   - Unverified quotes are automatically downgraded to `Missing`.
2. **Hybrid AI Architecture (Minimises API Token Usage)**
   - **Step 1:** Search extracted Dataset Knowledge Base & cache (`src/lib/dataset.ts` + `src/lib/dataset-generated.json` + `data/briefready-db.json`) — **0 AI API tokens**.
   - **Step 2:** Groq (`GROQ_API_KEY`) — fast free/low-cost tier.
   - **Step 3:** Gemini (`GEMINI_API_KEY`) — low-cost tier.
   - **Step 4:** OpenAI (`OPENAI_API_KEY`) — optional fallback.
   - **Step 5:** Local Ollama (`OLLAMA_BASE_URL`) — offline LLM option.
   - **Step 6:** Deterministic quote-backed local analyzer (`src/lib/demo-analyzer.ts`) — always available.

---

## 2. Application Pages & Features

| Route | Purpose | Key Features |
| :--- | :--- | :--- |
| `/` | Landing Page | Responsive SaaS navbar, hero with `Confirmed` / `Unclear` / `Missing` preview, feature grid, Hybrid AI pipeline, domain showcase, footer |
| `/login` | Sign In | Email/password validation, password visibility toggle, **Forgot Password** flow, **Continue with Google** (live OAuth if configured, instant local sign-in modal otherwise) |
| `/signup` | Sign Up | Account creation with session cookie auth, password visibility toggle, Google sign-in |
| `/dashboard` | Main Workspace | Collapsible sidebar with **New Chat**, **Project History**, **Saved Briefs**, **Knowledge Base**, and **Settings** |

### Inside `/dashboard` → New Chat
- **ChatGPT-style composer** with `.txt`, `.md`, `.csv`, `.json` file attachment, quick sample pills, **Ask AI**, and **Analyse Requirements**.
- **Requirement Analysis Tab:** Three visually distinct sections — **Confirmed** (emerald), **Unclear** (amber), and **Missing** (rose) with exact quotes and `Yes / No / Not Sure / Skip` approval buttons (`CLS-R04`–`CLS-R06`).
- **Recommendations Tab:** Selectable cards for **Features**, **Technologies**, **UI Layout**, and **Colour Palettes** (with HEX swatches from the dataset).
- **Project Brief & PDF Tab:** Every section is directly editable inline (title, original request, Confirmed/Unclear/Missing items, scope fields, selected features, tech stack tags, UI layout, deliverables checklist, and client questions), with **Save**, **Copy**, **`.MD`**, and **Download PDF** actions.

---

## 3. Dataset Integration

Extracted from the 3 supplied Excel workbooks via `scripts/extract-datasets.py` (zero external Python dependencies):

- **59 domain names & 169 subdomains** (`138` extracted profiles + curated built-in profiles)
- **2,424 questions** indexed across domain sheets
- **10 classification rules** (`CLS-R01`–`CLS-R10`)
- **Vague term detection rules** (`VAGUE_TERM_RULES`)
- **19 requirement checklist categories** (`DATASET_REQUIREMENT_CHECKLIST`)
- **Weighted Domain Matching (`matchDatasetDomains` in `src/lib/dataset.ts`):**
  - Blacklists generic stopwords (`home`, `about`, `contact`, `form`, `company`, `profile`, `role`, `pages`, etc.) so prompts are never misclassified into unrelated domains like *Employment & HR*.
  - Scores exact subdomain phrases, exact domain phrases, and a curated domain intent synonym map before falling back to cleaned keywords.
  - Supports **mixed-domain detection** (e.g., restaurant + online ordering).

---

## 4. Key Files & Project Structure

```text
e:\Freelancers\
├── scripts/
│   ├── extract-datasets.py          # Zero-dep Excel workbook extractor
│   └── test-verify.mjs              # 12/12 quote-verification unit tests
├── src/
│   ├── app/
│   │   ├── page.tsx                 # Public landing page
│   │   ├── layout.tsx               # Root layout & metadata
│   │   ├── globals.css              # Tailwind styles, animations & @media print PDF rules
│   │   ├── login/page.tsx           # Dedicated login page
│   │   ├── signup/page.tsx          # Dedicated signup page
│   │   ├── dashboard/page.tsx       # Personalized dashboard page
│   │   └── api/
│   │       ├── analyze/route.ts     # Hybrid AI + weighted KB + quote-verified analysis API
│   │       ├── chat/route.ts        # KB-first chatbot API with response caching
│   │       ├── projects/route.ts    # Save/list project history & briefs
│   │       ├── projects/[id]/route.ts # Delete saved project
│   │       └── auth/
│   │           ├── register/route.ts
│   │           ├── login/route.ts
│   │           ├── logout/route.ts
│   │           ├── me/route.ts
│   │           └── google/route.ts  # Google OAuth 2.0 + local instant sign-in
│   ├── components/
│   │   ├── BrandLogo.tsx
│   │   ├── AuthPageForm.tsx
│   │   ├── DashboardApp.tsx
│   │   └── BriefEditorView.tsx      # Fully editable brief + Copy / .MD / PDF export
│   └── lib/
│       ├── dataset.ts               # Rules, profiles, weighted domain matcher
│       ├── dataset-generated.json   # Extracted workbook data (59 domains, 169 subdomains)
│       ├── demo-analyzer.ts         # Deterministic quote-backed analyzer
│       ├── hybrid-ai.ts             # Groq -> Gemini -> OpenAI -> Ollama router
│       ├── prompt.ts                # LLM system prompt & response schema
│       ├── schema.ts                # Zod schemas & TypeScript types
│       ├── verify.ts                # Word-for-word quote verification engine
│       ├── auth.ts                  # HMAC-signed HttpOnly session cookies
│       ├── store.ts                 # Local JSON persistence (data/briefready-db.json)
│       └── samples.ts               # Sample client messages
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

## 5. Setup & Run Commands (Windows PowerShell)

```powershell
$env:PATH = "C:\Program Files\nodejs;$env:PATH"
cd e:\Freelancers

# 1. Install dependencies (if not already installed)
npm install

# 2. (Optional) Re-extract Excel datasets into src/lib/dataset-generated.json
npm run dataset:extract

# 3. Run quote-verification tests
npm run test:verify

# 4. Start the development server
npm run dev
```

Open `http://localhost:3000` (or the port printed by Next.js, e.g., `http://localhost:3001`).

### Optional `.env.local` Variables

```env
GROQ_API_KEY=
GEMINI_API_KEY=
OPENAI_API_KEY=
OLLAMA_BASE_URL=http://localhost:11434
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
SESSION_SECRET=replace-with-a-random-string
```

---

## 6. Exporting a Project Brief as `.md` or PDF

1. Open `/dashboard` and paste a client request.
2. Click **Analyse Requirements**.
3. Select features, technologies, and a colour palette in **Recommendations**.
4. Switch to **Project Brief & PDF**, make any inline edits you need, and click:
   - **`.MD`** to download the structured brief as a Markdown file.
   - **`Download PDF`** to open the clean print-ready PDF dialog (all input borders and UI chrome are hidden automatically).
   - **`Copy`** to copy the Markdown directly to your clipboard.
   - **`Save`** to persist it to **Project History** and **Saved Briefs**.
