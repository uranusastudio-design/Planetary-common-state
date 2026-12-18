# Planetary-common-state

Planetary Common State (PCS): An open research platform for Earth-system state estimation, data integration, and reproducible monitoring.

---

## Open Research Verification

**Check our mathematics. Then check your own with the same tools.**
*檢驗我們的數學，也用同一套工具檢驗你自己的。*

PCS runs a mathematical verification laboratory. It is open to anyone, it needs
no account and no write access to this repository, and it applies the same
standard to every researcher — including the people who built PCS.

The laboratory does not exist to show that an author is right. It exists to make
a mathematical claim something you can **check, repeat, doubt and refute**.

### Start here

| | |
|---|---|
| **Use it in your browser** | [`PCS_OBSERVATORY/experimental/mathematical-verification/`](PCS_OBSERVATORY/experimental/mathematical-verification/) — import LaTeX, a DOI or an arXiv ID, evaluate expressions at 20–512 digits, export a report. |
| **Repeat a published result** | [`experiments/PCS-RH-001/`](PCS_OBSERVATORY/experimental/mathematical-verification/experiments/PCS-RH-001/) — original inputs, original output and an independent re-run, CC BY 4.0. |
| **Tell us we are wrong** | [Open an issue](https://github.com/uranusastudio-design/Planetary-common-state/issues/new/choose) — five templates, below. |

```bash
git clone https://github.com/uranusastudio-design/Planetary-common-state
cd Planetary-common-state/PCS_OBSERVATORY/experimental/mathematical-verification
shasum -a 256 -c experiments/PCS-RH-001/SHA256SUMS
node reproduce-rh001.mjs experiments/PCS-RH-001/original
node --test *.test.mjs
```

If your numbers differ from ours, that is a finding and we want the issue.

### Your files stay yours

The browser laboratory parses everything locally. Nothing you open or paste is
uploaded, and PCS keeps no copy. **Do not post unpublished work or private
research data into a public issue** — describe the claim instead, or verify it
locally and publish only the report, if you want to publish anything at all.
Reports are private by default; publication is your action, never ours.

### Five ways to take part

| Template | Use it when |
|---|---|
| **Paper Verification Request** | You want a specific claim in a public paper checked. |
| **Mathematical Counterexample** | You found a point where a published claim appears to fail. |
| **Independent Reproduction** | You re-ran one of our computations — matching *or* not. Please file either way. |
| **Scientific Error Report** | Something PCS states is wrong, including in our own papers. |
| **Mathematical Model Contribution** | You have a model, experiment or reference value to propose. |

### What it cannot do

- **It cannot prove a theorem.** No counterexample found over a finite range is
  not a proof, and a computation finishing is not a result. `COMPLETE` is an
  execution word.
- **It cannot read mathematics out of a PDF reliably.** Those imports are held,
  not guessed at. Bring the LaTeX source.
- **It will not accept an AI-written formula as verified**, and it will not
  write a missing proof and attribute it to the author.
- **There is no overall score.** A single number would let a reader skip the only
  part that matters, which is which check produced which result.
- Everything it reports is computed and **UNVALIDATED**: no independent
  scientific body has reviewed it.

### 中文摘要

PCS 的數學驗證實驗室對所有研究者開放，不需要帳號，也不需要這個 repository 的寫入權限。
同一套標準適用於每一位研究者，**包括 PCS 的建立者本人**。

你可以匯入 LaTeX、DOI 或 arXiv 識別碼，用 PCS 既有的引擎以 20–512 位精度計算，
匯出驗證報告，並自行決定要不要公開。檔案在你的瀏覽器裡解析，不會上傳，PCS 不留副本。
**請勿把未發表或私人的研究資料貼進公開 issue。**

它做不到的事同樣寫清楚：它不能證明定理；有限範圍內找不到反例不是證明；
它無法可靠地從 PDF 讀出數學；它不會把 AI 寫的公式當成已驗證的公式；
它不給綜合分數。所有數值皆為計算結果，**UNVALIDATED**。

示範案例 PCS-RH-001 的原始輸入、原始輸出與獨立重跑都以 CC BY 4.0 公開，
任何人都可以重跑並反駁它。

---

## Repository layout

```
cloudflare/          Cloudflare Worker (pcs-backend) — API, tile proxy, D1 ingest
  src/index.js       Worker source
  schema.sql         D1 database schema (apply once per fresh deployment)
  wrangler.toml      Worker configuration
Apps/
  PCS-Weather-Earth/ React/Vite/CesiumJS weather-globe frontend
PCS_CONNECTORS/      Python data-connector scripts
PCS_OBSERVATORY/     Standalone observatory viewer
docs/                Additional documentation
```

---

## Cloudflare Worker

### Required secrets

Set these in Cloudflare via `wrangler secret put` before deploying:

| Secret                | Description                                              |
|-----------------------|----------------------------------------------------------|
| `OPENWEATHER_API_KEY` | OpenWeather API key for server-side tile proxying        |
| `EARTHDATA_TOKEN`     | NASA Earthdata bearer token for server-side NASA access  |
| `INGEST_SECRET`       | ****** required to call `POST /ingest/v1`          |

```bash
cd cloudflare
wrangler secret put OPENWEATHER_API_KEY   # paste key when prompted
wrangler secret put EARTHDATA_TOKEN        # paste NASA Earthdata bearer token
wrangler secret put INGEST_SECRET         # paste a strong random token
```

> **Never** hard-code these values in source files or commit them to git.
> The frontend does not receive NASA Earthdata credentials; all NASA requests
> are proxied through the Worker.

### NASA Earth Observation API

The Worker provides a server-side NASA Earthdata gateway under `/api/nasa/*`.
It authenticates to NASA with the `EARTHDATA_TOKEN` Cloudflare secret, returns
normalized JSON, applies Cloudflare Cache API TTLs per dataset, and never logs
or returns the bearer token.

Supported datasets:

| Route             | Dataset | Cache TTL  |
|-------------------|---------|------------|
| `/api/nasa/gibs`  | GIBS    | 1 hour     |
| `/api/nasa/modis` | MODIS   | 6 hours    |
| `/api/nasa/viirs` | VIIRS   | 6 hours    |
| `/api/nasa/firms` | FIRMS   | 30 minutes |
| `/api/nasa/smap`  | SMAP collection discovery | 12 hours   |

Status:

```bash
curl https://<pcs-backend>/api/nasa/status
```

Example dataset request:

```bash
curl "https://<pcs-backend>/api/nasa/modis?page_size=5&keyword=NDVI"
```

SMAP granule metadata discovery:

```bash
curl "https://<pcs-backend>/api/nasa/smap/granules?collection_concept_id=<collection-id>&start=2024-01-01T00:00:00Z&end=2024-01-02T00:00:00Z"
```

Latest PCS SMAP granule metadata defaults to `SPL4SMGP` version `008`
(`C3480440870-NSIDC_CPRD`) and checks 48 hours, 7 days, 30 days, then latest
available granules:

```bash
curl "https://<pcs-backend>/api/nasa/smap/latest"
```

All dataset routes return a normalized envelope:

```json
{
  "success": true,
  "source": "NASA Earthdata",
  "dataset": "MODIS",
  "status": 200,
  "timestamp": "2026-07-12T00:00:00.000Z",
  "data": {}
}
```

Errors are sanitized:

```json
{
  "success": false,
  "source": "NASA Earthdata",
  "dataset": "MODIS",
  "error": "NASA Earthdata request failed",
  "timestamp": "2026-07-12T00:00:00.000Z"
}
```

### D1 database initialisation

Run once against a fresh D1 database:

```bash
# Remote (production)
wrangler d1 execute pcsbackend --file=cloudflare/schema.sql

# Local development
wrangler d1 execute pcsbackend --local --file=cloudflare/schema.sql
```

The `cloudflare/schema.sql` file contains all table definitions and seed data
required for a clean deployment.

For an existing production database, apply the additive retrospective migration
instead of replaying the full baseline schema:

```bash
cd cloudflare
wrangler d1 execute pcsbackend --remote --file=migrations/0001_pcs_retrospective.sql
wrangler d1 execute pcsbackend --remote --file=migrations/0002_pcs_intelligence_layers.sql
```

The migration only uses guarded table/index creation and idempotent metadata
case-shell inserts. It does not drop, alter, delete, or overwrite existing data.

### Deployment

```bash
cd cloudflare
npm install          # or: pnpm install
wrangler deploy --keep-vars
```

GitHub Actions production deploys should use
`.github/workflows/deploy-cloudflare-worker.yml`,
which deploys from `cloudflare/` with `--keep-vars` so dashboard runtime
secrets remain bound.

### Local development

```bash
cd cloudflare
wrangler dev
```

---

## PCS-Weather-Earth frontend

See [`Apps/PCS-Weather-Earth/README.md`](Apps/PCS-Weather-Earth/README.md) for
full setup instructions.

Quick start:

```bash
cd Apps/PCS-Weather-Earth
cp .env.example .env          # then set VITE_PCS_BACKEND_URL
npm install
npm run dev
```

**Required environment variable:**

| Variable              | Description                               |
|-----------------------|-------------------------------------------|
| `VITE_PCS_BACKEND_URL`| URL of the deployed `pcs-backend` Worker  |

> The frontend does **not** handle any OpenWeather API key. All weather tile
> requests are proxied through the Worker.

---

## Security

See [SECURITY.md](SECURITY.md) for:

- Vulnerability reporting
- Leaked-secret remediation and git history purge commands
- Worker secret setup
- Environment file rules
