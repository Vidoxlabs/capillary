# Changelog

Earlier release and contract history lives in the `Changes` sections under `docs/contracts/`.

## Unreleased

### Added

- Typed memory origin (`'memory'`) and optional closed `memoryKind` validation/preservation on context packet items (`MEMORY_KINDS` in `src/packet.mjs`, `ORIGIN_CLASSES` in `src/provenance.mjs`) for epoch-guarded memory packet integration (`CAP-11.2`).

- Pack caller-supplied workspace context with deterministic selection, excerpts, budgets, and untrusted output framing (CAP-05, capillary#3).

- Capability ledger scaffold (`docs/capabilities/README.md`, `docs/capabilities/index.json`), lead capability specifications (`CAP-05`, `CAP-18`), ADR directory guide (`docs/adr/README.md`), and repository changelog (`docs/CHANGELOG.md`) (CAP-01, capillary#1).

### Changed

- Updated `AGENTS.md` read order to include `docs/capabilities/` and recorded the same-PR ledger rule (CAP-01, capillary#1).
