# BriefReady — AI-Powered Freelancer Project Assistant

**BriefReady** helps freelancers turn messy client messages (WhatsApp, email, Slack, or attached text files) into **quote-verified** requirements, smart feature/tech/design recommendations, and editable, PDF-ready project briefs — powered by a **Hybrid AI** approach that minimizes API token usage.

## Key Pages & Features

- **Landing Page (`/`)**: Modern SaaS landing page with responsive navbar, visual 3-card preview (`Confirmed`, `Unclear`, `Missing`), Hybrid AI token-saving pipeline, and Knowledge Base domain strip.
- **Login (`/login`) & Sign Up (`/signup`)**: Secure session-cookie auth forms with **password visibility toggle**, **Forgot Password** flow, and **Google Sign-In** placeholder/hook.
- **Personalized Dashboard (`/dashboard`)**: Responsive sidebar with:
  - **New Chat**: ChatGPT-style interface with message input, **file attachment** (`.txt`, `.md`, `.csv`, `.json`), quick sample pills, **Ask AI**, and **Analyse Requirements**.
  - **Requirement Analysis**: Three distinct sections (**Confirmed**, **Unclear**, **Missing**) with verbatim quotes and `Yes / No / Not Sure / Skip` approval buttons (`CLS-R04`–`CLS-R06`).
  - **Recommendation Cards**: Selectable **Features**, **Technologies**, **UI Layout**, and **Colour Palettes** (with HEX swatches from the supplied workbooks).
  - **Editable Project Brief**: Structured brief with editable fields, deliverables checklist, client questions, and **Save**, **Copy**, **`.MD`**, and **Download PDF** (print stylesheet) actions.
  - **Project History** & **Saved Briefs**: Reopen, edit, delete, or print previously saved briefs.
  - **Knowledge Base**: Searchable browser for Domain Profiles & Palettes, Vague Term Rules, Classification Rules (`CLS-R01`–`CLS-R10`), and Requirement Checklist.
  - **Settings**: Account details and Hybrid AI provider chain status.

## Hybrid AI Architecture (Token-Saving Order)

1. **Dataset Knowledge Base & Cache** (`src/lib/dataset.ts` + `data/briefready-db.json`) — **0 AI API tokens**
2. **Groq API** (`GROQ_API_KEY`) — fast free/low-cost tier
3. **Gemini API** (`GEMINI_API_KEY`) — low-cost tier
4. **OpenAI API** (`OPENAI_API_KEY`) — optional fallback
5. **Local Ollama** (`OLLAMA_BASE_URL`) — offline LLM alternative
6. **Deterministic Quote-Backed Analyzer** (`src/lib/demo-analyzer.ts` + `src/lib/verify.ts`) — always available fallback

> **Honesty Rule:** Catalogue entries from the Excel datasets are always labeled as **Suggestion** only. Nothing is marked **Confirmed** unless explicitly stated in the client's original message or approved by the user.

## Running Locally (Windows PowerShell)

```powershell
# Ensure Node.js is on PATH in this terminal session
$env:PATH = "C:\Program Files\nodejs;$env:PATH"
cd e:\Freelancers

# Check free disk space first if you previously hit ENOSPC (need ~1 GB free)
Get-PSDrive C, E

# Clean & install dependencies (no extra packages required)
npm install

# Run quote-verification tests
npm run test:verify

# Start the development server
npm run dev
```

Then open `http://localhost:3000`.

### If you see `ENOSPC: no space left on device`

```powershell
npm cache clean --force
Remove-Item -Recurse -Force node_modules, package-lock.json -ErrorAction SilentlyContinue
# Optional: redirect npm cache to E: if C: is nearly full
npm config set cache E:\npm-cache --global
npm install
```

## Optional Environment Variables (`.env.local`)

Copy `.env.example` to `.env.local` and fill in only the providers you want to enable:

- `GROQ_API_KEY`
- `GEMINI_API_KEY`
- `OPENAI_API_KEY`
- `OLLAMA_BASE_URL` (e.g. `http://localhost:11434`)
- `SESSION_SECRET`
# BriefReady

### AI-Powered Freelancer Assistant

🚀 Live Demo: https://briefready-navy-ten.vercel.app

BriefReady is an AI-powered platform designed to help
freelancers convert messy client conversations into
clear and structured project briefs.

## Features
- AI-powered chatbot
- Project requirement analysis
- Feature recommendations
- Colour palette suggestions
- Project brief generation
