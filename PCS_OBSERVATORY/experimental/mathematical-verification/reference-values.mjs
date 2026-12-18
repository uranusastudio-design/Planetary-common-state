/** PCS-MVL · What a comparison is actually comparing against.
 *
 * GPT ruling, 2026-12-18: checking zeta(3) or zeta(1/2) against a stored
 * high-precision decimal is NOT closed-form verification. zeta(3) has no known
 * closed form, and zeta(1/2) has none either. Calling such a check a
 * "closed-form verification" overstates it, and counting it in the same total
 * as zeta(2) = pi^2/6 hides the difference. The three kinds are therefore
 * separated here and counted separately.
 *
 * A reference value is not an independent verification of PCS. It is an
 * agreement with someone else's computation, and for DECIMAL_EXPANSION the
 * provenance of that computation is part of the record.
 */
export const REFERENCE_KINDS = Object.freeze({
  CLOSED_FORM: {
    id: 'CLOSED_FORM',
    establishes: 'That PCS reproduces a value a proved identity fixes exactly. The identity is the authority; the digits only have to agree with it.',
    doesNotEstablish: 'That any other value of the same function is right.',
  },
  DECIMAL_EXPANSION: {
    id: 'DECIMAL_EXPANSION',
    establishes: 'That PCS agrees with a published high-precision expansion to the digits compared.',
    doesNotEstablish: 'That either computation is correct. Two computations agreeing is agreement, not proof, and the published value is itself a computation.',
  },
  ZERO_LOCATION: {
    id: 'ZERO_LOCATION',
    establishes: 'That |f| is below the stated threshold at the stated point.',
    doesNotEstablish: 'That a zero is exactly there, nor that it is the only one nearby. See UNCERTAINTY_KINDS in counterexample.mjs.',
  },
});

export class ReferenceError_ extends Error {
  constructor(code, message) { super(message); this.name = 'ReferenceError_'; this.code = code; }
}

/**
 * Declare a reference value. `identity` is required for CLOSED_FORM and
 * `provenance` for DECIMAL_EXPANSION, so neither kind can be recorded without
 * the thing that makes it meaningful.
 */
export function reference({ label, kind, value, identity = null, provenance = null, digits = null, notes = [] }) {
  const spec = REFERENCE_KINDS[kind];
  if (!spec) throw new ReferenceError_('UNKNOWN_REFERENCE_KIND', `kind must be one of ${Object.keys(REFERENCE_KINDS).join(', ')}.`);
  if (kind === 'CLOSED_FORM' && !identity) throw new ReferenceError_('MISSING_IDENTITY', `${label}: a CLOSED_FORM reference must name the identity it rests on. If there is no known closed form, this is a DECIMAL_EXPANSION.`);
  if (kind === 'DECIMAL_EXPANSION' && !provenance) throw new ReferenceError_('MISSING_PROVENANCE', `${label}: a DECIMAL_EXPANSION reference must say where the digits came from.`);
  if (kind === 'DECIMAL_EXPANSION' && identity) throw new ReferenceError_('CONFLICTING_REFERENCE', `${label}: a reference with a known identity is a CLOSED_FORM, not a DECIMAL_EXPANSION.`);
  return Object.freeze({
    label, kind, value: String(value), identity, provenance, digits,
    establishes: spec.establishes, doesNotEstablish: spec.doesNotEstablish,
    notes: Object.freeze([...notes]),
  });
}

/** Count a set of checks by kind, with no combined total. */
export function tally(references) {
  const counts = { CLOSED_FORM: 0, DECIMAL_EXPANSION: 0, ZERO_LOCATION: 0 };
  for (const r of references) counts[r.kind]++;
  return Object.freeze({
    ...counts,
    combinedTotal: null,
    combinedTotalMeans: 'Deliberately null. A closed-form identity, an agreement with a published expansion and a residual below a threshold are three different kinds of evidence, and adding them up would hide which one a given check was.',
  });
}
