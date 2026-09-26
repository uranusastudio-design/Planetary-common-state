/**
 * corpus-check.mjs — compares the gate with the hand-written corpus.
 * Shared by pcs-semantic-corpus.test.mjs and the report script. It reads the
 * fixture's expectations and the gate's output; it never writes the fixture.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { analyseSemantics } from "./pcs-semantic-gate.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const CORPUS = JSON.parse(readFileSync(path.join(here, "fixtures", "semantic-corpus-v1.json"), "utf8"));

const norm = (s) => String(s ?? "").toLowerCase();

export function findReferent(result, match) {
  let pool = result.decisions;
  if (match.symbol) pool = pool.filter((d) => d.symbol === match.symbol);
  if (match.term) pool = pool.filter((d) => d.terms.some((t) => norm(t) === norm(match.term)));
  if (match.head) pool = pool.filter((d) => norm(d.head) === norm(match.head));
  return pool[match.index ?? 0] ?? null;
}

/** Every mismatch between one case's expectations and the gate, as strings. Empty means it holds. */
export function checkCase(c, options = {}) {
  const result = analyseSemantics(c.text, options);
  const e = c.expect || {};
  const out = [];
  if (e.referent_count !== undefined && result.decisions.length !== e.referent_count) out.push(`referent_count ${result.decisions.length} ≠ ${e.referent_count}`);
  if (e.no_direct_bind && result.decisions.some((d) => d.identity.status === "DIRECT_BIND")) out.push("a DIRECT_BIND was made where none may be");
  for (const want of e.claims_include || []) {
    if (!result.claims.some((cl) => Object.entries(want).every(([k, v]) => cl[k] === v))) out.push(`no claim ${JSON.stringify(want)}`);
  }
  for (const want of e.referents || []) {
    const d = findReferent(result, want.match);
    const tag = JSON.stringify(want.match);
    if (!d) { out.push(`${tag}: no such referent (have ${result.decisions.map((x) => `${x.symbol ?? ""}[${x.terms.join("|")}]`).join(", ")})`); continue; }
    const eq = (label, got, exp) => { if (exp !== undefined && got !== exp) out.push(`${tag} ${label}: ${JSON.stringify(got)} ≠ ${JSON.stringify(exp)}`); };
    const has = (label, got, exp) => { for (const r of exp || []) if (!got.includes(r)) out.push(`${tag} ${label}: missing ${r} (got ${got.join(",") || "none"})`); };
    eq("semantic_status", d.semantic.status, want.semantic_status);
    eq("sense", d.semantic.sense, want.sense);
    eq("basis", d.semantic.basis, want.basis);
    eq("scope", d.scope, want.scope);
    eq("mention_count", d.mentions.length, want.mention_count);
    eq("intrinsic_dimension", d.intrinsic_dimension, want.intrinsic_dimension);
    if (want.identity) { eq("identity.status", d.identity.status, want.identity.status); has("identity.reasons", d.identity.reasons, want.identity.reasons); eq("identity.primitive", d.identity.primitive, want.identity.primitive); }
    if (want.representation) { eq("representation.status", d.representation.status, want.representation.status); has("representation.reasons", d.representation.reasons, want.representation.reasons); eq("representation.rule", d.representation.rule, want.representation.rule); eq("representation.primitive", d.representation.primitive, want.representation.primitive); }
    if (want.buildability) { eq("buildability.status", d.buildability.status, want.buildability.status); has("buildability.reasons", d.buildability.reasons, want.buildability.reasons); }
    eq("placement", d.placement.status, want.placement);
    // Phase 3A.2 fields
    if (want.dimension) {
      const dm = d.dimension || {};
      if ("intrinsic" in want.dimension) eq("dimension.intrinsic", dm.intrinsic?.value ?? null, want.dimension.intrinsic);
      if ("ambient" in want.dimension) eq("dimension.ambient", dm.ambient?.value ?? null, want.dimension.ambient);
      if ("carrier" in want.dimension) eq("dimension.carrier", dm.carrier ?? null, want.dimension.carrier);
      if ("intrinsic_basis" in want.dimension) eq("dimension.intrinsic_basis", dm.intrinsic?.basis ?? null, want.dimension.intrinsic_basis);
      if ("ambient_basis" in want.dimension) eq("dimension.ambient_basis", dm.ambient?.basis ?? null, want.dimension.ambient_basis);
    }
    if (want.sphere_01_authorization !== undefined) {
      const pa = d.primitive_authorization || {};
      eq("sphere_01_authorization", pa.primitive === "3D.PRIMITIVE.SPHERE" ? pa.via : "NONE", want.sphere_01_authorization);
    }
    for (const n of want.negations || []) {
      if (!(d.negations || []).some((x) => Object.entries(n).every(([k, v]) => x[k] === v))) out.push(`${tag} negation ${JSON.stringify(n)} not found in ${JSON.stringify(d.negations)}`);
    }
    if (want.negations_none && (d.negations || []).length) out.push(`${tag} negations must be empty, got ${JSON.stringify(d.negations)}`);
    if (want.parameter_validation) {
      eq("parameter_validation.status", d.parameter_validation?.status, want.parameter_validation.status);
      has("parameter_validation.reasons", d.parameter_validation?.reasons || [], want.parameter_validation.reasons);
    }
    for (const sp of want.symbol_parameters || []) {
      if (!(d.symbol_parameters || []).some((x) => Object.entries(sp).every(([k, v]) => JSON.stringify(x[k]) === JSON.stringify(v)))) {
        out.push(`${tag} symbol parameter ${JSON.stringify(sp)} not found in ${JSON.stringify(d.symbol_parameters)}`);
      }
    }
    if (want.symbol_parameters_none && (d.symbol_parameters || []).length) out.push(`${tag} symbol_parameters must be empty, got ${JSON.stringify(d.symbol_parameters)}`);
    for (const p of want.parameters || []) {
      const hit = d.parameters.find((q) => q.name === p.name && JSON.stringify(q.value) === JSON.stringify(p.value)
        && (p.unit_text === undefined || q.unit_text === p.unit_text) && (p.unit === undefined || q.unit === p.unit)
        && (p.origin === undefined || q.origin === p.origin) && (p.polarity === undefined || q.polarity === p.polarity));
      const derived = p.origin === "DERIVED" && d.buildability.parameters_used.find((q) => q.name === p.name && q.value === p.value && q.origin === "DERIVED" && (p.unit_text === undefined || q.unit_text === p.unit_text));
      if (!hit && !derived) out.push(`${tag} parameter ${JSON.stringify(p)} not found in ${JSON.stringify(d.parameters.map((q) => [q.name, q.value, q.unit_text, q.origin, q.polarity]))}`);
    }
    for (const name of want.parameters_not_stated || []) {
      if (d.parameters.some((q) => q.name === name && q.origin === "STATED")) out.push(`${tag} parameter ${name} is STATED but must not be`);
    }
  }
  return { result, failures: out };
}
