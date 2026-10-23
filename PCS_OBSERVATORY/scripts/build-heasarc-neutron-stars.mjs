import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const sourceUrl = "https://heasarc.gsfc.nasa.gov/FTP/heasarc/dbase/tdat_files/heasarc_rasscndins.tdat.gz";
const documentationUrl = "https://heasarc.gsfc.nasa.gov/W3Browse/rosat/rasscndins.html";
const outputRoot = new URL("../assets/deep-space/compact-transient/", import.meta.url);
const rawDirectory = new URL("raw/", outputRoot);
const rawUrl = new URL("heasarc-rasscndins-2020-09-28.tdat", rawDirectory);
const outputUrl = new URL("neutron-stars.json", outputRoot);

const response = await fetch(sourceUrl);
if (!response.ok) throw new Error(`HEASARC RASSCNDINS download failed: ${response.status}`);
const compressed = Buffer.from(await response.arrayBuffer());
const raw = gunzipSync(compressed).toString("utf8");
const sourceSha256 = createHash("sha256").update(raw).digest("hex");
const lines = raw.split(/\r?\n/);
const dataStart = lines.indexOf("<DATA>");
if (dataStart < 0) throw new Error("HEASARC TDAT is missing <DATA>");
const rows = lines.slice(dataStart + 1).filter(line => line && !line.startsWith("<")).map(line => line.split("|"));
if (rows.length !== 147) throw new Error(`Expected 147 RASSCNDINS rows, received ${rows.length}`);

const slug = value => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const records = rows.filter(row => row[10] === "INS").map(row => {
  const [name, ra, dec, l, b, probabilityNoId, sourceType, alternativeName, facilities, hardnessRatio, insCategory] = row;
  const classification = /candidate/i.test(sourceType) ? "CANDIDATE" : /pulsar/i.test(sourceType) ? "CONFIRMED_PULSAR" : "CATALOG_INS";
  return {
    id: `pcs-compact:neutron-star:${slug(name)}`,
    canonicalName: alternativeName || name,
    aliases: [...new Set([name, alternativeName].filter(Boolean))],
    sourceType: "NEUTRON_STAR",
    sourceClass: "ISOLATED_NEUTRON_STAR",
    confirmationStatus: classification,
    catalogClassification: insCategory,
    catalogSourceType: sourceType || "UNSPECIFIED",
    catalogId: name,
    raDeg: Number(ra),
    decDeg: Number(dec),
    galacticLongitudeDeg: Number(l),
    galacticLatitudeDeg: Number(b),
    probabilityNoOffbandId: Number(probabilityNoId),
    followUpFacilities: facilities ? facilities.split("") : [],
    hardnessRatio: hardnessRatio === "" ? null : Number(hardnessRatio),
    distanceKpc: null,
    distanceMethod: "NOT_PROVIDED",
    positionPrecision: "RASS_NAME_PRECISION_J2000",
    referenceEpoch: "J2000.0",
    provenance: {
      source: "HEASARC RASSCNDINS",
      sourceTable: "heasarc_rasscndins",
      sourceSnapshot: "2020-09-28",
      catalogBibcode: "2010ApJ...714.1424T",
      retrievedAt: new Date().toISOString(),
    },
    references: [documentationUrl, "https://ui.adsabs.harvard.edu/abs/2010ApJ...714.1424T"],
  };
});
if (records.length !== 4) throw new Error(`Expected 4 catalog INS records, received ${records.length}`);

const bundle = {
  schemaVersion: "pcs-compact-transient-v1",
  datasetId: "pcs-ct-heasarc-rasscndins-v1",
  generatedAt: new Date().toISOString(),
  classification: { type: "NEUTRON_STAR", selection: "ins_category = INS", positionMode: "ANGULAR_SKY_ONLY" },
  counts: {
    sourceRows: rows.length,
    catalogIns: records.length,
    candidates: records.filter(record => record.confirmationStatus === "CANDIDATE").length,
    pulsars: records.filter(record => record.confirmationStatus === "CONFIRMED_PULSAR").length,
    withoutDistance: records.filter(record => record.distanceKpc == null).length,
  },
  sourceSnapshot: { url: sourceUrl, documentationUrl, table: "heasarc_rasscndins", created: "2020-09-28", modified: "2020-09-28", rows: 147, sha256: sourceSha256 },
  license: { access: "PUBLIC_HEASARC_TABLE", redistributionLicense: "NOT_EXPLICITLY_STATED", attribution: "HEASARC and Turner et al. 2010 required in PCS metadata" },
  knownLimitations: [
    "Only rows whose final HEASARC ins_category is INS are included; 36 Undetermined rows and 107 Not an INS rows are excluded.",
    "The source catalog provides angular positions but no distances; PCS prohibits physical 3D placement and physical focus.",
    "Catalog INS classification does not imply identical confirmation evidence: original source_type is retained and candidates remain labelled CANDIDATE.",
    "The source snapshot is based on a 2010 publication and is not a complete current census of all neutron stars.",
  ],
  sources: [{ name: "ROSAT All-Sky Survey Candidate Isolated Neutron Stars", provider: "NASA HEASARC", bibcode: "2010ApJ...714.1424T", url: documentationUrl }],
  records,
};

await mkdir(rawDirectory, { recursive: true });
await writeFile(rawUrl, raw);
await writeFile(outputUrl, `${JSON.stringify(bundle, null, 2)}\n`);
console.log(JSON.stringify({ sourceRows: rows.length, records: records.length, sourceSha256, raw: rawUrl.pathname, output: outputUrl.pathname }, null, 2));
