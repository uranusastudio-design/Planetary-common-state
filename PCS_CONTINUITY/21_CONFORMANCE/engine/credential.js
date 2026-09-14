// Credential type derivation. The declared_type field is a HINT ONLY.
import { CRED } from "./types.js";

const GENESIS_TYPE = {
  GENESIS_AUTHOR: CRED.AUTHOR,
  GENESIS_NON_AUTHOR: null, // determined by the declared genesis role, never AUTHOR
};

/**
 * Derive credential type from the provenance chain.
 * Rules:
 *   - chain[0] establishes the root type.
 *   - ROTATION preserves the current type (no escalation).
 *   - AUTHOR_SIGNED_ROTATION may raise to AUTHOR only if the author personally signed.
 *   - RECOVERY forces RECOVERED_OPERATIONAL_CREDENTIAL, permanently.
 *   - REBOOTSTRAP restarts the chain; it carries TRUST_DISCONTINUITY.
 * On conflict with declared_type, the chain wins (T22).
 */
export function deriveCredentialType(credential) {
  const chain = credential?.provenance_chain;
  if (!Array.isArray(chain) || chain.length === 0) {
    return { type: null, reason: "NO_PROVENANCE_CHAIN" };
  }

  const root = chain[0];
  let type;
  if (root.kind === "GENESIS_AUTHOR") type = CRED.AUTHOR;
  else if (root.kind === "GENESIS_NON_AUTHOR") type = root.genesis_role ?? CRED.CUSTODIAN;
  else if (root.kind === "REBOOTSTRAP") type = root.author_participated ? CRED.AUTHOR : CRED.RECOVERED_OPERATIONAL;
  else return { type: null, reason: "CHAIN_DOES_NOT_START_AT_GENESIS" };

  let recovered = type === CRED.RECOVERED_OPERATIONAL;

  for (const link of chain.slice(1)) {
    switch (link.kind) {
      case "ROTATION":
        // Type preservation. Rotation MUST NOT escalate type (T10).
        break;
      case "AUTHOR_SIGNED_ROTATION":
        // Only the author personally may raise a credential to AUTHOR.
        if (link.author_signed === true && !recovered) type = CRED.AUTHOR;
        else if (link.author_signed === true && recovered) {
          // The author may re-attest a recovered credential back to AUTHOR.
          type = CRED.AUTHOR;
          recovered = false;
        }
        break;
      case "RECOVERY":
        type = CRED.RECOVERED_OPERATIONAL;
        recovered = true;
        break;
      case "REBOOTSTRAP":
        type = link.author_participated ? CRED.AUTHOR : CRED.RECOVERED_OPERATIONAL;
        recovered = !link.author_participated;
        break;
      default:
        return { type: null, reason: `UNKNOWN_CHAIN_LINK:${link.kind}` };
    }
  }

  const terminatesAtAuthorAuthority =
    type === CRED.AUTHOR &&
    (chain[0].kind === "GENESIS_AUTHOR" ||
      chain.some((l) => l.kind === "AUTHOR_SIGNED_ROTATION" && l.author_signed === true) ||
      (chain[0].kind === "REBOOTSTRAP" && chain[0].author_participated === true));

  return {
    type,
    terminatesAtAuthorAuthority,
    declaredMismatch: credential.declared_type != null && credential.declared_type !== type,
    reason: "DERIVED_FROM_CHAIN",
  };
}

/** Only a chain-derived AUTHOR_CREDENTIAL may mint AUTHOR_VERIFIED / AUTHOR_ORIGINAL. */
export function mayMintAuthorVerified(credential) {
  const d = deriveCredentialType(credential);
  return d.type === CRED.AUTHOR && d.terminatesAtAuthorAuthority === true;
}

/** Validate a proposed rotation. Type escalation through rotation MUST fail. */
export function validateRotation(oldCredential, rotationLink) {
  const before = deriveCredentialType(oldCredential).type;
  const after = deriveCredentialType({
    ...oldCredential,
    provenance_chain: [...oldCredential.provenance_chain, rotationLink],
  }).type;

  if (before !== after) {
    const authorSigned = rotationLink.kind === "AUTHOR_SIGNED_ROTATION" && rotationLink.author_signed === true;
    if (!authorSigned) {
      return { ok: false, reason: "TYPE_ESCALATION_ATTEMPT", before, after };
    }
  }
  return { ok: true, before, after };
}
