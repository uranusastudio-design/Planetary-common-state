/**
 * pcs-specimen-link.js — PA-09E / Phase A · the line from a card to a viewer.
 *
 * Twenty primitive viewers have been deployed for months — FROZEN status, the
 * entry's definition, parameter sliders, playback. The registry has carried
 * each one's page in a `preview` field the whole time. The number of links
 * from the Observatory to any of them was zero, so a researcher reading their
 * own paper could not reach the tool the dictionary already had.
 *
 * This module makes that one link, and nothing more. The hard part is not the
 * href; it is that opening a viewer must not quietly turn into a claim.
 *
 *     Research Card → Dictionary Entry → Viewer
 *
 * is all the link establishes. It does not say the paper supplied the
 * parameters, that the shape on screen came from the paper, that the specimen
 * and the source object are mathematically equal, or that anything was
 * verified. So the link carries no source values at all — Phase A opens the
 * dictionary's own specimen, and says so in the words a reader meets.
 *
 * The one place this can go silently wrong is the mapping. A figure's
 * primitive and the registry's entry id are not the same vocabulary:
 *
 *     STREAMLINE     → 3D.PRIMITIVE.STREAMLINE_TUBE
 *     REGION         → 3D.PRIMITIVE.BOUNDARY_REGION
 *     SOLID          → 3D.PRIMITIVE.VOLUME
 *     POINT_STATE_4D → 4D.REPRESENTATION.POINT_STATE
 *
 * Four of them differ. A name-equality shortcut would open the wrong viewer
 * for those four and look right for the rest, which is why the mapping is
 * written out and a witness holds every binding kind against it.
 */

import { PRIMITIVES_3D, REPRESENTATION_LAYER_4D } from "./pcs-primitive-registry.js?v=closure-walks-offgraph-v45-ff5c8e6c";

const freeze = Object.freeze;

export const SPECIMEN_LINK_SPEC = freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-09E",
  phase: "A",
  name: "DICTIONARY_VIEWER_CONNECTION",
  version: "0.5-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "every bound primitive either reaches its own viewer or says it has no specimen",
  does_not_imply: freeze([
    "the paper supplied this primitive's parameters",
    "the shape in the viewer came from the paper",
    "the specimen and the source object are mathematically equal",
    "the paper verified this primitive",
    "the motion in the viewer came from observational data",
  ]),
});

/**
 * Figure primitive → registry entry id.
 *
 * Written out rather than derived. Where the two vocabularies agree the row
 * still exists, because a mapping that is half convention and half table is
 * one nobody can check.
 */
export const ENTRY_OF = freeze({
  SPHERE: "3D.PRIMITIVE.SPHERE",
  ELLIPSOID: "3D.PRIMITIVE.ELLIPSOID",
  CUBOID: "3D.PRIMITIVE.CUBOID",
  CYLINDER: "3D.PRIMITIVE.CYLINDER",
  CONE: "3D.PRIMITIVE.CONE",
  POINT_CLOUD: "3D.PRIMITIVE.POINT_CLOUD",
  CURVE: "3D.PRIMITIVE.CURVE",
  SURFACE: "3D.PRIMITIVE.SURFACE",
  MESH: "3D.PRIMITIVE.MESH",
  VECTOR: "3D.PRIMITIVE.VECTOR",
  VECTOR_FIELD: "3D.PRIMITIVE.VECTOR_FIELD",
  ISOSURFACE: "3D.PRIMITIVE.ISOSURFACE",
  TRAJECTORY: "3D.PRIMITIVE.TRAJECTORY",
  // The four where the vocabularies part company.
  SOLID: "3D.PRIMITIVE.VOLUME",
  STREAMLINE: "3D.PRIMITIVE.STREAMLINE_TUBE",
  REGION: "3D.PRIMITIVE.BOUNDARY_REGION",
  POINT_STATE_4D: "4D.REPRESENTATION.POINT_STATE",
});

/**
 * The entries after 17 that the dictionary defines and no viewer page covers.
 *
 * Named rather than left to fall through, so "no specimen" is a stated fact
 * about this phase and not a lookup that quietly returned nothing.
 */
export const NO_SPECIMEN_YET = freeze([
  "VECTOR_4D", "TRAJECTORY_4D", "FIELD_4D",
  "ND_COORDINATES", "ND_PROJECTION", "SLICE", "ANIMATION",
]);

const ALL_ENTRIES = freeze([...PRIMITIVES_3D, ...REPRESENTATION_LAYER_4D]);

/** The registry entry for a figure's primitive, or null. */
export function entryFor(primitive) {
  const id = ENTRY_OF[primitive];
  if (!id) return null;
  return ALL_ENTRIES.find((e) => e.id === id) ?? null;
}

/**
 * The link a card offers, as a record.
 *
 * `null` is never returned for a primitive this dictionary knows: a reader
 * who cannot open a specimen is told why, in the same shape as one who can.
 */
export function specimenLink(figure) {
  const primitive = figure?.primitive ?? null;
  if (!primitive) {
    return freeze({
      kind: "SPECIMEN_LINK", available: false, primitive: null,
      reason: "NO_PRIMITIVE", href: null,
      line: "this figure names no dictionary entry",
    });
  }
  if (NO_SPECIMEN_YET.includes(primitive)) {
    return freeze({
      kind: "SPECIMEN_LINK", available: false, primitive,
      reason: "NO_SPECIMEN_PAGE", href: null,
      // A missing viewer is PCS's own gap. It says nothing about the paper,
      // and it is not DICTIONARY_LIMIT: the dictionary carries this entry,
      // it is the inspector that does not exist yet.
      aboutTheSource: false,
      line: `the dictionary defines ${primitive} and PCS has not built an inspector for it yet`,
    });
  }
  const entry = entryFor(primitive);
  if (!entry || !entry.preview) {
    return freeze({
      kind: "SPECIMEN_LINK", available: false, primitive,
      reason: entry ? "ENTRY_HAS_NO_PREVIEW" : "NOT_IN_REGISTRY", href: null,
      aboutTheSource: false,
      line: entry
        ? `${primitive} is in the registry and names no preview page`
        : `${primitive} is not an entry this registry carries`,
    });
  }
  return freeze({
    kind: "SPECIMEN_LINK",
    available: true,
    primitive,
    entryId: entry.id,
    entryName: entry.en ?? null,
    // No query string, no parameters, no values. Phase A opens the
    // dictionary's own specimen and the href is the whole of it — a link that
    // carried the paper's numbers would be Phase B wearing Phase A's clothes.
    href: entry.preview,
    carriesSourceParameters: false,

    // The words a reader meets. Fixed text, not colour: two viewers of the
    // same entry can look identical and must still be told apart.
    label: "Open dictionary specimen",
    note: "查看 PCS 字典中此類幾何結構的可操作標本。標本數值不取自這篇論文。",
    mode: "DICTIONARY_SPECIMEN",

    // What the link does not establish. Carried on the record so a test can
    // hold them rather than a reader having to infer them.
    paperSuppliedParameters: false,
    shapeCameFromPaper: false,
    mathematicallyEqualToSource: false,
    paperVerified: false,
    motionFromObservation: false,

    line: `${entry.en ?? primitive} · dictionary specimen · PCS example values, not this paper's`,
  });
}

/**
 * Whether every kind a binding produced has an answer.
 *
 * The stage closes on every primitive either reaching its viewer or saying it
 * has none — not on the links being many. A run that silently dropped the
 * kinds it could not map would report a tidy number and leave a reader with
 * cards that do nothing.
 */
export function specimenCoverage(figures) {
  const kinds = [...new Set((Array.isArray(figures) ? figures : []).map((f) => f?.primitive).filter(Boolean))].sort();
  const links = kinds.map((k) => ({ primitive: k, link: specimenLink({ primitive: k }) }));
  const reachable = links.filter((r) => r.link.available);
  const explained = links.filter((r) => !r.link.available);
  const unknown = explained.filter((r) => r.link.reason === "NOT_IN_REGISTRY");
  return freeze({
    kind: "SPECIMEN_COVERAGE",
    stage: "PA-09E",
    phase: "A",
    kinds: freeze(kinds),
    reachable: freeze(reachable.map((r) => freeze({ primitive: r.primitive, href: r.link.href }))),
    withoutSpecimen: freeze(explained.map((r) => freeze({ primitive: r.primitive, reason: r.link.reason }))),
    // An entry nobody can explain is the one failure mode here: it means the
    // mapping and the dictionary have drifted apart.
    unmapped: freeze(unknown.map((r) => r.primitive)),
    closureMet: unknown.length === 0 && kinds.length > 0,
    closureReason: "every primitive the paper bound either reaches its own viewer or says why it has none",
    line: `${reachable.length} of ${kinds.length} kind(s) reach a dictionary specimen`
      + (explained.length ? ` · ${explained.length} have none, each with a reason` : "")
      + " · a specimen is the dictionary's object, never the paper's",
  });
}
