# Phase 0 Deliverable 3: GitHub Repository & Project Structure

## 1. Monorepo Layout (Created Locally)

```text
letsagri/
├── .github/workflows/ci.yml      # Automated CI: Web, Backend, AI policy checks
├── .editorconfig                 # Shared formatting rules
├── .gitignore                    # Node, Java, Kotlin/Android, Python, Terraform, secrets
├── docker-compose.yml            # Local Postgres 17, Mailpit, Adminer
├── README.md
├── docs/
│   ├── api/openapi-v1.yaml       # Unified OpenAPI 3.1 contract
│   ├── architecture/             # ADRs, DB conventions, design system
│   ├── phase0/                   # All 9 Phase 0 deliverables
│   └── local-setup.md
├── letsagri-web/                 # Next.js 16 + React + TS + Tailwind v4
├── letsagri-backend/             # Java 25 + Spring Boot 4.2.1 modular monolith
├── letsagri-mobile/              # Kotlin Multiplatform + Compose Multiplatform
├── letsagri-ai/                  # Phase 6 async AI crop-scan policy & model registry
└── letsagri-infra/               # GCP Terraform (dev/staging/prod)
```

## 2. Recommended GitHub Setup Checklist (Action Required in Your GitHub Org)
- [ ] Create private repository (e.g., `letsagri/letsagri-platform`)
- [ ] Push local repository (`git remote add origin <url> && git push -u origin main`)
- [ ] Branch strategy: `main` (protected, production), `develop` (integration/staging), short-lived `feat/*`, `fix/*`, `chore/*`
- [ ] Branch protection on `main` & `develop`:
  - Require pull request with ≥ 1 review
  - Require passing CI checks (`web`, `backend`, `ai-policy`)
  - Block force pushes and direct commits
- [ ] Enable Dependabot alerts & version updates for `npm`, `maven`, `gradle`, `github-actions`
- [ ] Enable Secret Scanning + Push Protection
- [ ] Add `CODEOWNERS` mapping `/letsagri-backend/`, `/letsagri-web/`, `/letsagri-mobile/`, `/letsagri-ai/`, `/letsagri-infra/`
