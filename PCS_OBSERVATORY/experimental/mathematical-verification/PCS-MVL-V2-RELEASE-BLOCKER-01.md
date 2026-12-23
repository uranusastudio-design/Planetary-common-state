# RELEASE BLOCKER · the public laboratory page does not run in a browser

> **Record of 2026-12-23.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Date:** 2026-12-23 (Asia/Taipei) · found during FINAL RELEASE step 5 (上線驗收)
**`G-REL-01 = OPEN`** · **`RELEASE = STOPPED BEFORE PUSH`**

Deploying this branch would replace a working public page with a dead one.

---

## 1 · What happens

Loading `PCS_OBSERVATORY/experimental/mathematical-verification/` from this branch,
the browser console reports:

```
Access to script at 'node:crypto' from origin 'http://localhost:4183' has been
blocked by CORS policy: Cross origin requests are only supported for protocol
schemes: chrome, chrome-extension, ..., http, https.
Failed to load resource: net::ERR_FAILED
```

`mvl.mjs` never executes. The static HTML still renders, so the page **looks**
fine — but every interactive function is dead: the EN / 中文 switch does nothing,
and Import, Evaluate and Build report are all unreachable.

**Measured, not inferred.** Clicking 中文 on this branch left the page in English.
Clicking 中文 on `https://planetarycommonstate.org/...` switched it to Chinese
with a clean console. The live site works; this branch does not.

## 2 · The chain

```
mvl.mjs
  └─ import { buildReport, toMarkdown, toJSON } from './verification-report.mjs'
       └─ import { reportStatusFor, ... } from './execution-record.mjs'
            └─ import { createHash } from 'node:crypto'      ← line 33, top-level, static
```

`source-contract.mjs`, also on that path, carries a `node:` import too. A static
top-level `node:` specifier cannot be resolved by any browser, so the whole module
graph fails and `mvl.mjs` is never evaluated.

## 3 · When it broke

| | |
| --- | --- |
| introduced by | **`2d9e81d5`** — *"fix(u4): bind the computation to the claim, and the review to the semantics"* |
| how | that commit added `import … from './execution-record.mjs'` to `verification-report.mjs` |
| at v1 (`4122d921`, what production serves) | `verification-report.mjs` imported only `verification-status.mjs` — browser-safe |
| `mvl.mjs` | its own imports are **unchanged** since v1 |

So the page has been broken on this branch since U4, through **32 subsequent
commits**, every acceptance round, and every freeze.

**This is not caused by today's page edit.** That edit changed prose in
`index.html` and strings in `mvl.mjs`'s I18N table and added two i18n keys. It
touched no import. The two modules on the failing path are frozen and verified
byte-identical to `2d9e81d5` at this release.

## 4 · Why nothing caught it

Every test runs under `node --test`, where `node:crypto` resolves. **440 of 440
passing says nothing about whether a browser can load the page**, and
`modules.test.mjs` enumerates the modules the page loads only to scan them for
exfiltration, never to check that a browser could resolve them.

This is the same class of error as the two closed at the last freeze — a green
suite reporting on something other than what was claimed — and it is the reason
the earlier record says that verifying the files is not verifying the page. It
was found only by loading the page.

It also puts a question against one sentence the page itself prints: *"a
measurement on this live page recorded zero requests from every action it
offers."* On this branch a dead page would record zero requests trivially. That
measurement was taken against the live v1 page, which does work, so the sentence
is not thereby false — but the same measurement repeated here would prove nothing.

## 5 · Status and what is NOT being done

`RELEASE = STOPPED BEFORE PUSH`, per the directive's own step 5: 若必要驗收失敗，
停止發布. Nothing has been pushed and nothing deployed.

The fix belongs in the U4 modules — giving the browser path a `crypto.subtle` or
injected-hash route instead of a static `node:crypto` import, or splitting the
report builder from the execution-record binding. All of those are changes to
frozen core verification modules, which the release directive's step 1 explicitly
excludes (不修改核心數學驗證引擎). **No such change was attempted.**

The page corrections from step 1 are committed and stand on their own: they are
accurate, and they are what the page should say whenever it next runs.

Not done, and deliberately: no test was relaxed, no module was reopened, no
status was marked DEPLOYED or PASS, and the blocker was not downgraded to get a
release out.

---

`G-REL-01 = OPEN` · `DEPLOYMENT_STATUS = NOT_DEPLOYED` ·
`PRODUCTION_ACCEPTANCE = FAIL (step 5, MVL public function)`

---

*Added 2026-12-23, after the fix. Everything above is the original record.*
G-REL-01 is closed in `PCS-MVL-V2-G-REL-01-CLOSURE-01.md`. Section 5 suggested
`crypto.subtle`; that route was examined and not used, for the reasons given there.
