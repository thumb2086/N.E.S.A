# N.E.S.A. v1 Architecture

## Scope

v1 focuses on fixed staffing and a stable execution loop:

- Companies, agents, bus logs, work orders, comments, approvals, cost events, and audit trail.
- Parser and semantic validation for the N.E.S.A. packet format.
- Budget reservation, bankruptcy fuse, and entropy thresholds.
- Basic heartbeat using polling plus row locking.
- Dashboard shell for human oversight.

Spawn remains a v2 capability. The schema keeps compatibility fields such as `spawned_by` and `spawn_ticket`.

## Packet Format

```text
[SENDER] INTENT @TARGET #ACTION &CONTEXT !PRIORITY
```

Example:

```text
[O-PM] ACT @E-BACKEND #ASSIGN &TKT_001 !8
```

## Neon Notes

Use a pooled Neon URL for `DATABASE_URL` and a direct Neon URL for `DIRECT_URL`. Prisma migrations should use the direct connection to avoid PgBouncer limitations.
