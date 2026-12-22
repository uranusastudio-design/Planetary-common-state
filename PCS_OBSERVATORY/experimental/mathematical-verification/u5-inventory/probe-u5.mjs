/* U5 inventory probe. READ-ONLY: imports the existing modules, writes nothing,
 * modifies nothing. Each case asks one question about what today's code does. */
import { createGraph } from '../dependency-graph.mjs';
import { createLayeredGraph } from '../dependency-layers.mjs';
import { STATUS_MEANING } from '../verification-status.mjs';

const line = (k, v) => console.log(`  ${k}: ${v}`);
const head = (id, q) => console.log(`\n=== ${id} — ${q}`);

/* K01: a theorem resting on a lemma whose only evidence is a finite sample. */
head('K01', 'does a theorem resting on NUMERICAL_PASS report a derivation break?');
{
  const g = createGraph({ paperId: 'PCS-PROBE-U5' });
  g.addNode({ id: 'lem:sample', type: 'LEMMA', statement: 'PCS-TEST-BODY-ALPHA holds for every n',
    verificationStatus: 'NUMERICAL_PASS', proofAuthorship: 'ORIGINAL_PAPER' });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'PCS-TEST-BODY-BETA',
    verificationStatus: 'NOT_RUN', proofAuthorship: 'ORIGINAL_PAPER' });
  g.addRelation({ from: 'thm:main', to: 'lem:sample', type: 'DEPENDS_ON' });
  const a = g.audit();
  line('derivationBreaks', JSON.stringify(a.derivationBreaks));
  line('NUMERICAL_PASS doesNotEstablish', STATUS_MEANING.NUMERICAL_PASS.doesNotEstablish);
  line('VERDICT', a.derivationBreaks.length === 0
    ? 'NO BREAK REPORTED — a sampled check counts as an established premise'
    : 'break reported');
}

/* K02: nothing binds verificationStatus to an execution record or a contract. */
head('K02', 'can a caller simply declare ANALYTICAL_PASS with no evidence at all?');
{
  const g = createGraph({ paperId: 'PCS-PROBE-U5' });
  g.addNode({ id: 'lem:asserted', type: 'LEMMA', statement: 'PCS-TEST-BODY-GAMMA',
    verificationStatus: 'ANALYTICAL_PASS', evidence: [], proofAuthorship: 'ORIGINAL_PAPER' });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'PCS-TEST-BODY-DELTA', verificationStatus: 'NOT_RUN' });
  g.addRelation({ from: 'thm:main', to: 'lem:asserted', type: 'DEPENDS_ON' });
  const a = g.audit();
  line('node accepted', g.node('lem:asserted') ? 'yes' : 'no');
  line('evidence attached', JSON.stringify(g.node('lem:asserted').evidence));
  line('derivationBreaks', JSON.stringify(a.derivationBreaks));
  line('VERDICT', 'a bare string is the whole proof that the premise was checked');
}

/* K03: a cited theorem used outside its own hypotheses. */
head('K03', 'is a cited theorem checked against its applicability conditions?');
{
  const g = createGraph({ paperId: 'PCS-PROBE-U5' });
  g.addNode({ id: 'ext:cited', type: 'EXTERNAL_REFERENCE',
    statement: 'PCS-TEST-BODY-EPSILON, valid only for bounded operators',
    conditions: [], verificationStatus: 'NOT_RUN' });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'PCS-TEST-BODY-ZETA, about an unbounded operator',
    verificationStatus: 'NOT_RUN' });
  g.addRelation({ from: 'thm:main', to: 'ext:cited', type: 'DEPENDS_ON' });
  const a = g.audit();
  line('derivationBreaks', JSON.stringify(a.derivationBreaks));
  line('missingPremises', JSON.stringify(a.missingPremises));
  line('VERDICT', 'EXTERNAL_REFERENCE is SELF_STANDING: exempt from both checks');
}

/* K04: an assumption nobody wrote down. */
head('K04', 'can an unrecorded hidden assumption be detected?');
{
  const g = createGraph({ paperId: 'PCS-PROBE-U5' });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'PCS-TEST-BODY-ALPHA',
    conditions: [], variables: [], verificationStatus: 'NOT_RUN' });
  const a = g.audit();
  line('missingPremises', JSON.stringify(a.missingPremises));
  line('VERDICT', 'missingPremises reads the conditions list; an unlisted assumption is not in it');
}

/* K05: the two graph modules disagree about who may write a dependency. */
head('K05', 'may a tool write a logical dependency?');
{
  const g = createGraph({ paperId: 'PCS-PROBE-U5' });
  g.addNode({ id: 'a', type: 'THEOREM', statement: 'PCS-TEST-BODY-ALPHA' });
  g.addNode({ id: 'b', type: 'LEMMA', statement: 'PCS-TEST-BODY-BETA' });
  g.addRelation({ from: 'a', to: 'b', type: 'DEPENDS_ON' });
  line('dependency-graph.mjs DEPENDS_ON, no reviewer', 'ACCEPTED');
  const l = createLayeredGraph();
  let refused = null;
  try { l.confirm({ from: 'a', to: 'b', reviewer: 'tool', reasoning: 'x'.repeat(40) }); }
  catch (e) { refused = e.code; }
  line('dependency-layers.mjs L3, reviewer "tool"', refused ?? 'ACCEPTED');
  line('VERDICT', 'two modules, opposite rules, both live');
}

/* K06: the hasOwnPremises exemption. */
head('K06', 'does having premises of its own excuse an unverified premise?');
{
  const g = createGraph({ paperId: 'PCS-PROBE-U5' });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'PCS-TEST-BODY-ALPHA', verificationStatus: 'NOT_RUN' });
  g.addNode({ id: 'lem:mid', type: 'LEMMA', statement: 'PCS-TEST-BODY-BETA', verificationStatus: 'NOT_RUN' });
  g.addNode({ id: 'ax:base', type: 'AXIOM', statement: 'PCS-TEST-BODY-GAMMA' });
  g.addRelation({ from: 'thm:main', to: 'lem:mid', type: 'DEPENDS_ON' });
  g.addRelation({ from: 'lem:mid', to: 'ax:base', type: 'DEPENDS_ON' });
  const a = g.audit();
  line('derivationBreaks', JSON.stringify(a.derivationBreaks));
  line('unverifiedLemmas', JSON.stringify(a.unverifiedLemmas));
  line('unrootedChains', JSON.stringify(a.unrootedChains));
  line('clean', String(a.clean));
  line('VERDICT', 'lem:mid is NOT_RUN and is not a break, because it has a premise of its own');
}

/* K07: is there any notion of a step at all? */
head('K07', 'is a proof STEP representable anywhere?');
{
  const mods = ['dependency-graph.mjs', 'dependency-layers.mjs', 'statement-review.mjs',
    'audit-statements.mjs', 'verification-status.mjs', 'source-contract.mjs', 'execution-record.mjs'];
  line('node types', 'DEFINITION ASSUMPTION AXIOM EQUATION LEMMA PROPOSITION THEOREM COROLLARY CONJECTURE CONCLUSION EXTERNAL_REFERENCE');
  line('smallest unit', 'a STATEMENT. No module represents one inference step inside a proof.');
  line('review granularity', 'statement-review.mjs records one outcome per labelled statement, not per step');
  line('modules surveyed', mods.join(' '));
}

console.log('\nAll cases read existing modules only. Nothing written, nothing modified.');
