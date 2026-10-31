# Phase 10.4 Cloudflare Pages Read-Only Attestation

**Attestation time:** 2026-10-31 20:27 Asia/Taipei (12:27 UTC)

**Mode:** read-only audit; no push, deployment, configuration, credential refresh, or authenticated-dashboard action
**Formal freeze:** **NO**

## Scope and evidence classes

- **VERIFIED_PUBLIC** — a public deployment URL was retrieved during this audit.
- **VERIFIED_HISTORICAL_AUTHENTICATED** — an existing Wrangler log records a prior authenticated Cloudflare API response; it is not a fresh control-plane query.
- **VERIFIED_LOCAL** — local Git/source evidence.
- **PARTIAL / UNVERIFIED** — evidence cannot be freshly obtained under this audit's constraints.

The local Wrangler OAuth access token was expired; a read-only `GET /client/v4/accounts` returned HTTP 403 (`Invalid access token`). No login, token refresh, retry with another credential, API write, or dashboard action was attempted.

## Accepted Phase 10 deployment

| Field | Result | Evidence |
|---|---|---|
| Pages project | `pcs-observatory` — **PARTIAL** | Historical Wrangler API paths name the project; fresh API access unavailable. |
| Deployment ID | `5875fe63-fc3f-471f-8898-6891624bf731` — **VERIFIED_HISTORICAL_AUTHENTICATED** | `wrangler-2026-10-29_14-27-15_095.log:68`; deployment-status polling is also recorded in `wrangler-2026-10-29_14-26-14_228.log`. |
| Environment | Production — **VERIFIED_HISTORICAL_AUTHENTICATED** | Historical deployment listing. |
| Production branch | `main` — **VERIFIED_HISTORICAL_AUTHENTICATED** | Historical deployment listing. |
| Source commit | `68f2916` prefix — **VERIFIED_HISTORICAL_AUTHENTICATED**; full `68f291606263ebe0db12918ed7c4b9a0f179e1c6` — **VERIFIED_LOCAL** | Historical listing plus accepted Git baseline. A fresh control-plane full-SHA field is **UNVERIFIED**. |
| Deployment time/status | **PARTIAL** | Historical listing recorded it at “17 seconds ago” (then “2 minutes ago”); fresh API status and absolute timestamp cannot be read with the expired token. |
| Deployment-specific root and route | **VERIFIED_PUBLIC** | `https://5875fe63.pcs-observatory.pages.dev/` and `/PCS_OBSERVATORY/scientific-cartography/` each returned HTTP 200 in this audit. |

## Current production asset parity

All seven public responses below matched the accepted Phase 10 baseline SHA-256 exactly. This verifies bytes served now, not Cloudflare's internal build provenance.

| Asset | Bytes | SHA-256 | Result |
|---|---:|---|---|
| `index.html` | 26,182 | `4f06d12ebd3e021868e96dc48e7ca325da54242863945861ac81b40236382533` | PASS |
| `temporal-analysis-workspace.mjs` | 19,156 | `afbe43895bffe2e60fc4d857137b2a855846365160d02f5632dd3ef598e3a4e5` | PASS |
| `cross-object-temporal-comparison-engine.mjs` | 5,957 | `78d65c0ff246c7b6562e3b54babae52b50e15e19ee82cc61503770483fccfc45` | PASS |
| `phase9-analysis-engine.mjs` | 11,211 | `ff03f75f1d4a03663626594e2ec02f374864e07b432153a56729f00260bbb549` | PASS |
| `output/temporal-4d-v1/registry.json` | 96,312 | `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24` | PASS |
| `output/phase9-temporal-analysis-v1/registry.json` | 2,609 | `60efcc32dee1d22dca788fa732bc62bbed967faf98c0ef495822251b0a39e23a` | PASS |
| `output/phase9-temporal-analysis-v1/kepler-75-temporal-analysis/scientific.json` | 22,345 | `9b0302ac3689da38d56440d1f01bf9d5d1ad867e1f8c98b38c28c1fdcb68da8e` | PASS |

The deployed `index.html` still declares `lang="zh-Hant"`. The approved Phase 10.4 local commit `0e2aff1c9c6f26dea3756d20caf736848c90e67c` changes that metadata to `lang="en"`, but is local-only, unpushed, and **NOT DEPLOYED**. The observed deployed hash is the pre-10.4 accepted hash, which independently confirms this distinction.

## Historical Active/404 record

Deployment `a734da74-a29d-43d0-9e22-7417a990a512` appears in the same historical listing as Production on `main`, source prefix `68f2916`, with status `Active` (`wrangler-2026-10-29_14-27-15_095.log:70`). The contemporaneous Phase 10 release log records that its deployment-specific host returned HTTP 404 and that it was rejected as production acceptance evidence ([2026-10-29 work log](/Users/alvin/.openclaw/workspace/memory/work-logs/2026/2026-10/2026-10-29.md)).

During this audit, that host now returned HTTP 200 for both root and scientific-cartography route, with an `index.html` hash matching the accepted baseline. This **does not retroactively replace** the recorded Active/404 failure: it establishes current public availability only. `Active` was never treated as sufficient release proof; the accepted evidence remains deployment `5875fe63-…` plus runtime and byte-parity checks.

## Differences and remaining limitations

1. Fresh Cloudflare control-plane data is **PARTIAL**: deployment state, absolute timestamp, full commit SHA linkage, build command, output directory, and account-side asset manifest remain **UNVERIFIED** because the existing access token has expired.
2. Public runtime and seven selected asset responses are **PASS** and byte-identical to the accepted Phase 10 baseline.
3. The live deployment predates the local Phase 10.4 `lang="en"` commit; no claim is made that it is deployed.
4. Historical browser/scientific acceptance and artifact-provenance PASS evidence is preserved; this audit neither reruns nor reinterprets it.

## Attestation conclusion

`CLOUDFLARE_ATTESTATION: PARTIAL`

`PRODUCTION_PUBLIC_ASSET_PARITY: PASS (7/7)`
`FORMAL_FREEZE: NO`

To complete the control-plane portion, obtain a fresh **read-only** Cloudflare Pages credential or separately authorize a Wrangler OAuth refresh, then query only the project and target deployment records. No deployment authorization is implied.
