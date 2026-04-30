# N.E.S.A.

N.E.S.A. (Networked Entropy-controlled Symbolic Agents) is a virtual company operating system for budget-constrained, auditable AI agents.

This repository contains the v1 foundation:

- TypeScript monorepo with Turborepo and pnpm workspaces
- Prisma schema for the core N.E.S.A. data model
- N.E.S.A. packet parser package
- API service with bootstrap, budget guard, entropy manager, heartbeat, and ticket endpoints
- Next.js dashboard shell for Boardroom, Bus, Approvals, and Organization views

## Quick Start

1. Copy `.env.example` to `.env` and fill Neon `DATABASE_URL` and `DIRECT_URL`.
2. Install dependencies:

```bash
pnpm install
```

3. Validate Prisma and build:

```bash
pnpm prisma:validate
pnpm build
pnpm test
```

4. Start development:

```bash
pnpm dev
```

## GitHub Publishing

The intended repository target is public `N.E.S.A`. If `gh auth status` reports an invalid token, run:

```bash
gh auth login -h github.com
```

Then create/push:

```bash
gh repo create N.E.S.A --public --source=. --remote=origin --push
```
