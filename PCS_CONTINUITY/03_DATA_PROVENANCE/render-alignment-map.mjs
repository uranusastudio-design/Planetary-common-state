/**
 * render-alignment-map.mjs — renders the alignment map as SVG.
 *
 * Every link's style is decided by alignment-gate.js, not by this file. A link
 * that the gate refuses is drawn as refused; there is no path here that can
 * draw a Level D correspondence as though it carried an inference.
 *
 * The figure carries its own evidentiary level and its own statement of what
 * it does not establish, following the model of Appendix B.2 of the source.
 *
 * Reproducible: run it again on the same JSON and the bytes are identical.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { figureLinkDecision, DECISION } from "./alignment-gate.js";

const levels = JSON.parse(readFileSync(new URL("./millennium-v3-alignment-levels.json", import.meta.url), "utf8"));
const chapters = JSON.parse(readFileSync(new URL("./millennium-v3-chapter-alignments.json", import.meta.url), "utf8"));
const defs = levels.level_definitions;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cut = (s, n) => { const t = String(s ?? ""); return t.length <= n ? t : t.slice(0, n - 1) + "…"; };

const STYLE = {
  [DECISION.ALLOWED]:            { stroke: "#7ddba0", dash: "none",    w: 2.0, badge: "#7ddba0" },
  [DECISION.ALLOWED_WITH_LABEL]: { stroke: "#e6c86a", dash: "7 4",     w: 1.6, badge: "#e6c86a" },
  [DECISION.REFUSED]:            { stroke: "#5a6270", dash: "2 5",     w: 1.2, badge: "#5a6270" },
  [DECISION.UNKNOWN_LEVEL]:      { stroke: "#c4666e", dash: "1 6",     w: 1.2, badge: "#c4666e" },
};

const W = 1500, PAD = 46, ROW = 36, CH_HEAD = 40;
const XM = PAD + 16, XL0 = 470, XL1 = 760, XP = 790, XB = 1330;

let y = 196, body = "";
for (const ch of chapters.chapters) {
  const lb = ch.alignments.filter((a) => a.load_bearing).length;
  body += `<text x="${PAD}" y="${y}" class="ch">CH ${ch.chapter} · ${esc(ch.problem.toUpperCase())}</text>`
        + `<text x="${PAD + 300}" y="${y}" class="chmeta">§${esc(ch.section)} · ${esc(ch.table)} · load-bearing ${lb}/${ch.alignments.length}</text>`
        + `<line x1="${PAD}" y1="${y + 10}" x2="${W - PAD}" y2="${y + 10}" class="rule"/>`;
  y += CH_HEAD;

  for (const a of ch.alignments) {
    const v = figureLinkDecision(a.level, defs);
    const s = STYLE[v.decision];
    const badge = a.level === null ? "—" : a.level;

    body += `<text x="${XM}" y="${y}" class="mo">${esc(cut(a.mathematical_object, 52))}</text>`;

    if (a.physical_object === null) {
      const why = a.null_reason === "INTERNAL_TO_MATHEMATICS" ? "internal to mathematics" : "no correspondence at present";
      body += `<line x1="${XL0}" y1="${y - 5}" x2="${XL1}" y2="${y - 5}" stroke="${s.stroke}" stroke-width="${s.w}" stroke-dasharray="1 7" opacity=".5"/>`
            + `<text x="${XP}" y="${y}" class="nullpo">— ${esc(why)}</text>`;
    } else {
      body += `<line x1="${XL0}" y1="${y - 5}" x2="${XL1}" y2="${y - 5}" stroke="${s.stroke}" stroke-width="${s.w}" stroke-dasharray="${s.dash}"/>`
            + `<circle cx="${XL0}" cy="${y - 5}" r="2.6" fill="${s.stroke}"/>`
            + `<circle cx="${XL1}" cy="${y - 5}" r="2.6" fill="${s.stroke}"/>`
            + `<text x="${XP}" y="${y}" class="po">${esc(cut(a.physical_object, 54))}</text>`;
    }

    body += `<rect x="${XB}" y="${y - 14}" width="22" height="18" rx="3" fill="none" stroke="${s.badge}" stroke-width="1.1"/>`
          + `<text x="${XB + 11}" y="${y - 1}" class="badge" fill="${s.badge}">${esc(badge)}</text>`;

    if (v.decision === DECISION.ALLOWED_WITH_LABEL) body += `<text x="${XB + 30}" y="${y - 1}" class="tag" fill="${s.badge}">CONJECTURAL</text>`;
    if (v.decision === DECISION.REFUSED)            body += `<text x="${XB + 30}" y="${y - 1}" class="tag" fill="${s.badge}">NOT A LINK</text>`;
    if (a.corrected_in_v3)                          body += `<text x="${XM - 13}" y="${y}" class="mark" fill="#c4666e">✕</text>`;
    if (a.newly_added_in_v3)                        body += `<text x="${XM - 13}" y="${y}" class="mark" fill="#7ddba0">+</text>`;

    y += ROW;
  }
  y += 10;
}

const all = chapters.chapters.flatMap((c) => c.alignments);
const count = (d) => all.filter((a) => figureLinkDecision(a.level, defs).decision === d).length;
const H = y + 172;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="ui-monospace,'SF Mono',Menlo,Consolas,monospace">
<style>
  .bg{fill:#0b0d11}
  text{fill:#c9d1d9}
  .h1{font-size:23px;letter-spacing:.14em;fill:#e8edf4}
  .hdr{font-size:11.5px;fill:#7d8896;letter-spacing:.05em}
  .ch{font-size:13px;letter-spacing:.1em;fill:#e8edf4;font-weight:600}
  .chmeta{font-size:10.5px;fill:#6f7885;letter-spacing:.04em}
  .mo{font-size:12px;fill:#c9d1d9}
  .po{font-size:12px;fill:#a6b0bd}
  .nullpo{font-size:11.5px;fill:#6f7885;font-style:italic}
  .badge{font-size:10.5px;text-anchor:middle;font-weight:600}
  .tag{font-size:8.5px;letter-spacing:.09em}
  .mark{font-size:11px;text-anchor:middle}
  .rule{stroke:#1e242e;stroke-width:1}
  .ft{font-size:10.5px;fill:#6f7885}
  .ftk{font-size:10.5px;fill:#98a2b0}
  .neg{font-size:11px;fill:#c4666e}
</style>
<rect class="bg" width="${W}" height="${H}"/>

<text x="${PAD}" y="52" class="h1">STRUCTURAL ALIGNMENT MAP</text>
<text x="${PAD}" y="76" class="hdr">MILLENNIUM PROBLEMS GEOMETRIC PHYSICAL ALIGNMENT V3.0 · SECTION x.8 TABLES · CRITERIA §3.3</text>
<text x="${PAD}" y="94" class="hdr">${all.length} ALIGNMENTS · ${count(DECISION.ALLOWED)} CARRY AN INFERENCE · ${count(DECISION.ALLOWED_WITH_LABEL)} CONJECTURAL · ${count(DECISION.REFUSED)} CARRY NO ARGUMENTATIVE WEIGHT</text>
<text x="${PAD}" y="112" class="hdr">LINK STYLE DECIDED BY alignment-gate.js · NO PATH DRAWS A REFUSED LEVEL AS A LINK · UNKNOWN LEVEL FAILS CLOSED</text>
<line x1="${PAD}" y1="128" x2="${W - PAD}" y2="128" class="rule"/>

<text x="${PAD}" y="152" class="ftk">A identity</text><line x1="${PAD + 78}" y1="148" x2="${PAD + 128}" y2="148" stroke="#7ddba0" stroke-width="2"/>
<text x="${PAD + 140}" y="152" class="ftk">B rigorous limit</text><line x1="${PAD + 250}" y1="148" x2="${PAD + 300}" y2="148" stroke="#7ddba0" stroke-width="2"/>
<text x="${PAD + 312}" y="152" class="ftk">C dictionary, unproven</text><line x1="${PAD + 468}" y1="148" x2="${PAD + 518}" y2="148" stroke="#e6c86a" stroke-width="1.6" stroke-dasharray="7 4"/>
<text x="${PAD + 530}" y="152" class="ftk">D verbal analogy</text><line x1="${PAD + 640}" y1="148" x2="${PAD + 690}" y2="148" stroke="#5a6270" stroke-width="1.2" stroke-dasharray="2 5"/>
<text x="${PAD + 706}" y="152" class="ftk"><tspan fill="#c4666e">✕</tspan> corrected in V3.0    <tspan fill="#7ddba0">+</tspan> omission found by the grading</text>
<text x="${PAD}" y="172" class="ft">§3.3  inferences travel only along A or B · C must be labelled conjectural · D may not appear as a link in an argument</text>

${body}

<line x1="${PAD}" y1="${H - 138}" x2="${W - PAD}" y2="${H - 138}" class="rule"/>
<text x="${PAD}" y="${H - 114}" class="ftk">SOURCE</text><text x="${PAD + 96}" y="${H - 114}" class="ft">millennium-v3.0 · DOI 10.5281/zenodo.22769958 · Alvin Lin / 林俊宏 · September 2026</text>
<text x="${PAD}" y="${H - 96}" class="ftk">SUPPORT</text><text x="${PAD + 96}" y="${H - 96}" class="ft">INFERRED — the author's own correspondences, levels and upgrade conditions. Not extracted third-party fact.</text>
<text x="${PAD}" y="${H - 78}" class="ftk">EXTRACTION</text><text x="${PAD + 96}" y="${H - 78}" class="ft">VISION_READ · NEEDS_VERIFICATION · transcribed from rendered pages, not parsed from the PDF text layer</text>
<text x="${PAD}" y="${H - 60}" class="ftk">GRADING</text><text x="${PAD + 96}" y="${H - 60}" class="ft">§13.4 — levels are assigned by the author; borderline B/C cases may be disputed. The table makes disputes specific.</text>
<text x="${PAD}" y="${H - 36}" class="ftk">EVIDENTIARY LEVEL</text>
<text x="${PAD + 176}" y="${H - 36}" class="neg">Rendering of a graded correspondence table. It does NOT establish any correspondence,</text>
<text x="${PAD + 176}" y="${H - 20}" class="neg">does NOT verify any level assignment, and establishes nothing about any of the seven problems.</text>
<text x="${W - PAD}" y="${H - 20}" class="ft" text-anchor="end">GENERATED BY render-alignment-map.mjs · REPRODUCIBLE · SYNTHETIC 0</text>
</svg>
`;

writeFileSync(new URL("./alignment-map.svg", import.meta.url), svg);
console.log(`alignment-map.svg  ${all.length} alignments  ${svg.length} bytes`);
console.log(`ALLOWED ${count(DECISION.ALLOWED)}  WITH_LABEL ${count(DECISION.ALLOWED_WITH_LABEL)}  REFUSED ${count(DECISION.REFUSED)}  UNKNOWN ${count(DECISION.UNKNOWN_LEVEL)}`);
