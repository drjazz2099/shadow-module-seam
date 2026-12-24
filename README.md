# shadow-module-seam

A tiny, runnable, **zero-dependency Node ESM** example demonstrating the legacy refactoring patterns from **[AI Software Factories & Legacy: Where Engineering Goes Next](https://jazzkang.ch/insights/when-throughput-hits-legacy)**:

1. **Legacy Core (`src/legacy-billing.mjs`):** intentionally messy, stuffed with years of `if` blocks, client exceptions, and 5-Rappen Swiss rounding quirks.
2. **New Shadow Subsystem (`src/shadow-billing.mjs`):** clean, small, agent-ready module handling the **boring 80%** standard cases.
3. **Boundary Seam + Anti-Corruption Layer (`src/router-seam.mjs`):** translates legacy payloads, routes standard cases to the shadow subsystem while bouncing exceptions back to the quarantined core, runs **one-way data sync + drift reconciliation**, and checks the **hard retirement trigger**.
4. **Golden-Master Snapshot Test (`test/golden-master.test.mjs`):** pins real outputs from the legacy core so you spot parity drift immediately.

## Run It

```bash
node --test
```

Zero packages to install. Requires Node 20+.

## Key Rule

- **Single source of truth:** never dual-write blindly. The old core stays authoritative while the shadow copy receives one-way synced state and logs drift.
- **Explicit exit trigger:** `canRetireLegacy()` refuses to cut the temporary suture out until parity holds over the required sample count with zero mismatches.

## Context

Read the full AI Software Factory trilogy at [jazzkang.ch](https://jazzkang.ch):

1. [Building an AI Software Factory: From Ticket to Production](https://jazzkang.ch/insights/building-an-ai-software-factory)
2. [Kanban for Your AI Software Factory: Engineering Flow](https://jazzkang.ch/insights/kanban-dashboard-for-ai-software-factory)
3. [AI Software Factories & Legacy: Where Engineering Goes Next](https://jazzkang.ch/insights/when-throughput-hits-legacy)

## License

MIT © 2026 Jazz Kang
