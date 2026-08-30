const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=__dirname;
test("official Planck spectra preserve exact D_l convention and contiguous multipoles",()=>{for(const kind of ["tt","te","ee"]){const data=JSON.parse(fs.readFileSync(path.join(root,"assets/deep-space/planck/derived/cosmology",`${kind}.json`)));assert.equal(data.quantity,"D_l = l(l+1)C_l / 2pi");assert.equal(data.rows.length,data.rowCount);assert.equal(data.rows[0][0],data.multipoleRange[0]);assert.equal(data.rows.at(-1)[0],data.multipoleRange[1]);}});
