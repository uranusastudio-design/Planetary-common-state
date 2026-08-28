/** PCS S4 UI supplement — read-only projection of production graph.behaviors. */
export const BEHAVIOR_MAP_SCHEMA = "pcs-dynamic-behavior-map-ui-v1";

const unique = (values) => [...new Set((values || []).filter(Boolean))];
const valueOf = (field) => field?.value || field || "UNKNOWN";

function intersection(left, right) {
  const values = new Set(right || []);
  return unique((left || []).filter((entry) => values.has(entry)));
}

function explicitChainOverlap(a, b) {
  const overlap = intersection(a.behavior_chain, b.behavior_chain);
  return overlap.length >= 2 ? overlap : [];
}

function stateSequence(a, b) {
  const aTo = a.state_transition?.to_state;
  const bFrom = b.state_transition?.from_state;
  if (aTo && bFrom && aTo === bFrom) return { source: a.behavior_id, target: b.behavior_id, context: aTo };
  const bTo = b.state_transition?.to_state;
  const aFrom = a.state_transition?.from_state;
  if (bTo && aFrom && bTo === aFrom) return { source: b.behavior_id, target: a.behavior_id, context: bTo };
  return null;
}

export function deriveBehaviorRelations(behaviors) {
  const profiles = behaviors || [];
  const relations = [];
  for (let left = 0; left < profiles.length; left += 1) {
    for (let right = left + 1; right < profiles.length; right += 1) {
      const a = profiles[left], b = profiles[right];
      const sequence = stateSequence(a, b);
      const sharedPhenomenon = a.source_phenomenon_id && a.source_phenomenon_id === b.source_phenomenon_id ? a.source_phenomenon_id : null;
      const chain = explicitChainOverlap(a, b);
      const evidence = intersection(a.evidenceIds, b.evidenceIds);
      let type = null, context = null, source = a.behavior_id, target = b.behavior_id;
      if (sequence) ({ source, target, context } = sequence), type = "EXPLICIT_STATE_SEQUENCE";
      else if (chain.length) type = "EXPLICIT_BEHAVIOR_CHAIN", context = chain.join(" → ");
      else if (sharedPhenomenon) type = "SHARED_PHENOMENON", context = sharedPhenomenon;
      // One broad/shared passage is not sufficient to claim a behavior relation.
      // Require two independent shared evidence identities for this fallback.
      else if (evidence.length >= 2) type = "SHARED_EVIDENCE_CONTEXT", context = evidence.join(",");
      if (type) relations.push({ relation_id: `${source}--${target}--${type}`, source_behavior_id: source, target_behavior_id: target, relation_type: type, context, evidence_ids: evidence });
    }
  }
  return relations;
}

export function relatedBehaviorIds(selectedId, relations) {
  const related = new Set(selectedId ? [selectedId] : []);
  for (const relation of relations || []) {
    if (relation.source_behavior_id === selectedId) related.add(relation.target_behavior_id);
    if (relation.target_behavior_id === selectedId) related.add(relation.source_behavior_id);
  }
  return related;
}

export function layoutBehaviorNodes(behaviors, width = 900, height = 560) {
  const profiles = behaviors || [], positions = new Map();
  if (!profiles.length) return positions;
  const columns = Math.max(1, Math.ceil(Math.sqrt(profiles.length * 1.35)));
  const rows = Math.ceil(profiles.length / columns);
  profiles.forEach((behavior, index) => {
    const column = index % columns, row = Math.floor(index / columns);
    positions.set(behavior.behavior_id, { x: ((column + 0.5) * width) / columns, y: ((row + 0.5) * height) / rows });
  });
  return positions;
}

export function behaviorMapFingerprint(behaviors) {
  return JSON.stringify((behaviors || []).map((behavior) => ({ id: behavior.behavior_id, family: valueOf(behavior.behavior_family), phenomenon: behavior.source_phenomenon_id, evidenceIds: behavior.evidenceIds, chain: behavior.behavior_chain, transition: behavior.state_transition })));
}
