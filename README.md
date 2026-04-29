# How I Used AI (Claude Code / Gemini)

This section outlines the collaborative process between myself and AI tools (Claude Code/Gemini) to build the Campaign Manager.

### 🛠️ What tasks you delegated to Claude Code

- **System Scaffolding & Monorepo Architecture:** I tasked the AI with designing a robust Yarn v4 Workspaces structure.
- **Requirements Verification:** I used the AI to audit my proposed database schema against the project requirements.
- **Roadmap Development:** I collaborated with the AI to define a phased rollout for features to ensure a lean but extensible codebase.

### 💬 2–3 real prompts you used

1.  **System Scaffolding:** Design a production-ready monorepo structure using Yarn 4 based on these requirements.
2.  **Requirement Verification:** Audit the backend implementation against these requirements.
3.  **Architectural Roadmap:** Define a 3-phase technical roadmap to ensure that the requirements can be covered step by step.

### ⚠️ Where Claude Code was wrong or needed correction

- **Shared Types:** Without intervention, the AI was not able to identify that there are shared data structures.
- **Frontend Polish:** The AI was not able to identify bad UX/UI, I had to prompt more instructions

### 🚫 What you would not let Claude Code do — and why

- **Secret & Key Management:** I never allow AI to generate or handle actual database passwords, JWT secrets, or API keys.

### Prerequisites

- Docker & Docker Desktop
- Node.js 24+ (if running locally without Docker)

### Installation & Development

1.  **Clone the repository**
2.  **Launch the environment:**
    - docker compose up --build
    - docker compose exec backend yarn seed
3.  **Access the application:**
    - **Backend:** `http://localhost:3001`
    - **Frontend:** `http://localhost:5173`
    - **Database Admin (pgAdmin):** `http://localhost:5050`
