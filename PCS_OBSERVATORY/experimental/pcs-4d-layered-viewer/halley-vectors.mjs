/** Shared, deterministic parser for stored JPL Halley state vectors. */
const requireValue = (condition, message) => { if (!condition) throw new Error(message); };
/** Parses exact returned samples. No interpolation or orbital propagation. */
export function parseHalleyVectors(payload, timeMapping) {
  if(payload?.schemaVersion==='pcs-horizons-response-bundle-v1'){
    requireValue(timeMapping.length===64&&payload.responses?.length===2,'Expected two 32-epoch source responses');
    return payload.responses.flatMap((response,index)=>parseHalleyVectors(JSON.parse(response.body),timeMapping.slice(index*32,(index+1)*32)));
  }
  requireValue(payload?.signature?.source === 'NASA/JPL Horizons API' && payload.signature.version === '1.2' && !payload.error, 'Unexpected Horizons API signature/error');
  const result = payload.result;
  requireValue(typeof result === 'string', 'Missing Horizons result');
  const assertions = [
    [/Target body name:\s*1P\/Halley\s*\{source:\s*JPL#75\}/,'target and orbit solution'],
    [/Center body name:\s*Sun \(10\)\s*\{source:\s*DE441\}/,'origin'],
    [/Center-site name:\s*BODY CENTER/,'center site'],
    [/Output units\s*:\s*AU-D/,'units'],
    [/Output type\s*:\s*GEOMETRIC cartesian states/,'geometric state'],
    [/Output format\s*:\s*2 \(position and velocity\)/,'state fields'],
    [/Reference frame\s*:\s*Ecliptic of J2000\.0/,'reference plane'],
    [/IAU76 obliquity of 84381\.448 arcseconds wrt ICRF X-Y plane/,'ICRF orientation'],
    [/Step-size\s*:\s*DISCRETE TIME-LIST/,'exact time list'],
    [/JDTDB,\s*Calendar Date \(TDB\)/,'TDB time scale'],
    [/data arc: 1835-08-21 to 1994-01-11/,'observation arc']
  ];
  for (const [pattern,name] of assertions) requireValue(pattern.test(result), `Unverified Horizons ${name}`);
  const blocks = [...result.matchAll(/\$\$SOE\s*([\s\S]*?)\s*\$\$EOE/g)];
  requireValue(blocks.length === 1, 'Expected one Horizons data block');
  const rows = blocks[0][1].trim().split(/\r?\n/);
  requireValue(rows.length === timeMapping.length && [32,64].includes(rows.length), 'Unexpected source sample count');
  return rows.map((line,index) => {
    const fields = line.split(',').map(value => value.trim());
    requireValue(fields.length === 9 && fields[8] === '', 'Malformed Horizons vector row');
    const numeric=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/;
    requireValue([fields[0],...fields.slice(2,8)].every(value=>numeric.test(value)), 'Missing or invalid Horizons numeric field');
    const [jdTdb,,...state] = fields.slice(0,8).map((value,i) => i === 1 ? value : Number(value));
    requireValue(Number.isFinite(jdTdb) && state.length === 6 && state.every(Number.isFinite), 'Non-finite Horizons vector');
    // Horizons returns JDTDB to 9 decimals: <= 0.1 ms serialization error.
    requireValue(Math.abs(jdTdb-timeMapping[index].requestedJdTdb) <= 1e-9, 'Returned epoch differs from requested TDB instant');
    requireValue(index === 0 || jdTdb > Number(rows[index-1].split(',')[0]), 'Unordered source epochs');
    return {epoch:timeMapping[index].epoch,jdTdb,calendarTdb:fields[1],position:state.slice(0,3),velocity:state.slice(3)};
  });
}

