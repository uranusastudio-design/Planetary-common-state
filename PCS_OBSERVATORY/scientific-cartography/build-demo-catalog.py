"""Build deterministic, source-pinned catalog charts for the first public demo.

Run from any directory: python build-demo-catalog.py
No network, source mutation, distance inference or catalogue identity merging.
"""
import csv
import hashlib
import json
import math
import os
from pathlib import Path

os.environ.setdefault('MPLCONFIGDIR', '/tmp/pcs-demo-matplotlib')
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import LineCollection
import numpy as np

HERE = Path(__file__).resolve().parent
OBS = HERE.parent
OUT = HERE / 'output/demo-catalog-v1'
GENERATED = '2026-11-08'
PINS = json.loads((HERE / 'demo-source-pins.json').read_text())['sources']
# Equinox, coordinate epoch and retrieval date are separate source facts.
# These documentation pins accompany the numerical source pins above.
COORDINATE_REFERENCES = {
    'CANTAT_GAUDIN_2020': dict(
        asset='assets/deep-space/canonical-search/raw/cantat-gaudin-2020-ReadMe',
        sha256='4551d27383352ab18b5edf913a26361692120e2884c9a01c71220386af9a647e',
        sourceCoordinateFrame='ICRS', coordinateEpoch='J2015.5', coordinateEquinox=None,
        note='Table 1 RAdeg/DEdeg: mean member ICRS coordinates at Ep=2015.5; no propagation applied.'),
    'OPENNGC': dict(
        asset='assets/deep-space/canonical-search/raw/openngc-NGC_guide.txt',
        sha256='b7fca022985daa0f41a8bc8dd7028513e4db9ca96a2cfc380b68ff4c2e812810',
        sourceCoordinateFrame='Equatorial J2000', coordinateEpoch='J2000.0', coordinateEquinox=None,
        note='Source guide explicitly labels RA and Dec as J2000 Epoch; native coordinates retained.'),
    'HARRIS': dict(
        asset='assets/deep-space/canonical-search/raw/heasarc_globclust.tdat.gz',
        sha256='985518eb00afe332db53e7dcde5cb123f67688fa16eb9a0997f116c79bacb85b',
        sourceCoordinateFrame='Equatorial; source equinox J2000', coordinateEpoch=None, coordinateEquinox='J2000',
        note='HEASARC GLOBCLUST header declares equinox=2000; a coordinate observation epoch is not supplied.'),
}
plt.rcParams.update({'font.family': 'DejaVu Sans', 'svg.hashsalt': 'pcs-demo-catalog-v1',
                     'text.color': '#e6e0ce', 'axes.labelcolor': '#e6e0ce',
                     'xtick.color': '#abbcc5', 'ytick.color': '#abbcc5',
                     'axes.edgecolor': '#537181', 'axes.facecolor': '#09131c',
                     'figure.facecolor': '#09131c', 'font.size': 11})


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_source(relative):
    data = (OBS / relative).read_bytes()
    expected = PINS[relative]
    if digest(data) != expected['sha256'] or len(data) != expected['bytes']:
        raise ValueError(f'Source pin mismatch: {relative}')
    return json.loads(data)


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def valid_sky(row):
    return finite(row.get('raDeg')) and 0 <= row['raDeg'] < 360 and finite(row.get('decDeg')) and abs(row['decDeg']) <= 90


def snapshot(relative, name, epoch, url, terms):
    return dict(name=name, asset='../' + relative, sha256=PINS[relative]['sha256'],
                bytes=PINS[relative]['bytes'], version=epoch, url=url, terms=terms)


def core_coordinate_metadata(row):
    family = row.get('sourceFamily')
    reference = COORDINATE_REFERENCES.get(family, {})
    return dict(sourceFamily=family,
                sourceCoordinateFrame=reference.get('sourceCoordinateFrame'),
                coordinateEpoch=reference.get('coordinateEpoch'),
                coordinateEquinox=reference.get('coordinateEquinox'),
                sourceCoordinateReference={k: ('../'+v if k=='asset' else v)
                                           for k,v in reference.items() if k in ['asset','sha256','note']} or None)


def dump(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n')


def plate(definition, rows, folder):
    fig = plt.figure(figsize=(16, 9), dpi=100)
    if definition['kind'] == 'sky':
        ax = fig.add_axes([.08, .19, .84, .61], projection='mollweide')
        longitude = np.radians((180 - np.array([r['raDeg'] for r in rows]) + 180) % 360 - 180)
        latitude = np.radians([r['decDeg'] for r in rows])
        ax.scatter(longitude, latitude, s=9 if len(rows) < 100 else 3, c='#80d0e7', alpha=.75, linewidths=0)
        ticks = np.arange(-150, 151, 30)
        ax.set_xticks(np.radians(ticks), [f'{(180-x)%360}°' for x in ticks])
        ax.set_yticks(np.radians([-60, -30, 0, 30, 60]), ['−60°', '−30°', '0°', '+30°', '+60°'])
        ax.grid(color='#315568', alpha=.55, linewidth=.6)
        ax.set_xlabel('Right ascension (degrees; increases left)')
        ax.set_ylabel('Declination')
        caption = 'Mollweide projection · source catalog directions · no distance or physical shape inferred'
    else:
        ax = fig.add_axes([.09, .19, .82, .61])
        if definition['kind'] == 'filaments':
            segments = [np.array(r['positionsMpcH'])[:, :2] for r in rows]
            ax.add_collection(LineCollection(segments, colors='#80d0e7', linewidths=.35, alpha=.7))
            ax.autoscale()
            caption = 'Published filament spine samples · XY projection · no wall or surface inferred'
        else:
            ax.scatter([r['positionMpcH'][0] for r in rows], [r['positionMpcH'][1] for r in rows],
                       s=6, c='#d8abf5', linewidths=0, alpha=.75)
            caption = 'Published ZOBOV center markers · fixed point size · no radius, boundary or void volume rendered'
        ax.set_aspect('equal', adjustable='datalim')
        ax.set_xlabel('ICRS Cartesian X (comoving Mpc/h)')
        ax.set_ylabel('ICRS Cartesian Y (comoving Mpc/h)')
        ax.grid(color='#315568', alpha=.5)
    fig.text(.06, .93, definition['title'], fontsize=21, weight='bold')
    unique_names = len({r['name'] for r in rows})
    identity_note = f' · {unique_names:,} distinct display names' if unique_names != len(rows) else ''
    fig.text(.06, .885, f"{len(rows):,} source records{identity_note} · {definition['epoch']}", fontsize=12, color='#abbcc5')
    fig.text(.06, .085, caption, fontsize=10)
    fig.text(.06, .055, 'Source: ' + definition['credit'], fontsize=10, color='#abbcc5')
    fig.text(.06, .028, 'Survey footprint and source selection apply; blank regions are not evidence of absence.', fontsize=9, color='#abbcc5')
    for extension in ['svg', 'png', 'pdf']:
        metadata = {'Date': None} if extension == 'svg' else {'CreationDate': None, 'ModDate': None} if extension == 'pdf' else {}
        fig.savefig(folder / f'plate.{extension}', metadata=metadata)
        if extension == 'svg':
            svg = folder / 'plate.svg'
            svg.write_text('\n'.join(line.rstrip() for line in svg.read_text().splitlines()) + '\n')
    plt.close(fig)


def emit(definition):
    source_rows = definition['rows']
    rows = [r for r in source_rows if valid_sky(r)] if definition['kind'] == 'sky' else source_rows
    if not rows or len({r['id'] for r in rows}) != len(rows):
        raise ValueError(f"Empty or duplicate source identities: {definition['slug']}")
    folder = OUT / definition['slug']
    folder.mkdir(parents=True, exist_ok=True)
    object_id = 'catalog:demo:' + definition['slug']
    product_id = 'pcs-cartography:demo:' + definition['slug'] + ':v1'
    scientific = dict(schemaVersion='pcs-demo-catalog-chart-v1', productId=product_id,
                      canonicalObjectId=object_id, kind=definition['kind'], title=definition['title'],
                      objectClass=definition['class'], coordinateFrame=definition['frame'],
                      units=definition['units'], referenceEpoch=definition['epoch'],
                      scientificFidelity=definition['fidelity'], recordCount=len(rows),
                      uniqueDisplayNames=len({r['name'] for r in rows}),
                      excludedInvalidCoordinates=len(source_rows)-len(rows),
                      excludedRecords=[dict(id=r['id'],name=r['name'],reason='No valid equatorial direction supplied; no position inferred') for r in source_rows if definition['kind']=='sky' and not valid_sky(r)],
                      sourceSnapshots=definition['sources'], limitations=definition['limits'],
                      nullPolicy='Source nulls remain null; no inferred distance, motion or uncertainty.', records=rows)
    for key in ['coordinateContract', 'sourceContract', 'sourceMetadata']:
        if key in definition:
            scientific[key] = definition[key]
    dump(folder / 'scientific.json', scientific)
    columns = list(dict.fromkeys(key for row in rows for key in row))
    with (folder / 'data.csv').open('w', newline='') as stream:
        writer = csv.DictWriter(stream, fieldnames=columns, lineterminator='\n')
        writer.writeheader()
        for row in rows:
            writer.writerow({k: json.dumps(v, ensure_ascii=False, separators=(',', ':')) if isinstance(v, (list, dict)) else v for k, v in row.items()})
    plate(definition, rows, folder)
    checksums = {}
    for name in ['plate.svg', 'plate.png', 'plate.pdf', 'scientific.json', 'data.csv']:
        data = (folder / name).read_bytes()
        if len(data) >= 25 * 1024 * 1024:
            raise ValueError(f'Pages asset too large: {name}')
        checksums[name] = dict(bytes=len(data), sha256=digest(data))
    dump(folder / 'manifest.json', dict(schemaVersion='pcs-demo-chart-manifest-v1', generatedAt=GENERATED,
                                      productId=product_id, recordCount=len(rows), checksums=checksums,
                                      sourceSnapshots=definition['sources']))
    base = f"output/demo-catalog-v1/{definition['slug']}/"
    obj = dict(canonicalObjectId=object_id, canonicalName=definition['title'], aliases=[],
               physicalScale=definition['scale'], objectClass=definition['class'], capabilityStatus='SOURCE_CHART_AVAILABLE')
    product = dict(canonicalObjectId=object_id, productId=product_id, productType=definition['type'],
                   title=definition['title'], physicalScale=definition['scale'], objectClass=definition['class'],
                   epoch=definition['epoch'], epochMode='SOURCE_CATALOG_EPOCH', coordinateFrame=definition['frame'],
                   units=definition['units'], scientificFidelity=definition['fidelity'],
                   sourceDatasets=[s['name'] for s in definition['sources']], viewCount=1,
                   recordCount=len(rows), demoCatalog=True, legendText=definition['limits'][0],
                   limitationsSummary=' '.join(definition['limits']), availableFormats=['PDF', 'SVG', 'PNG', 'JSON', 'CSV'],
                   previewPath=base+'plate.png', files={k:base+v for k,v in [('PDF','plate.pdf'),('SVG','plate.svg'),('PNG','plate.png'),('JSON','scientific.json'),('CSV','data.csv')]},
                   manifestPath=base+'manifest.json')
    return obj, product


def main():
    # Validate every pin before creating any output.
    sources = {path: read_source(path) for path in PINS}
    for reference in COORDINATE_REFERENCES.values():
        if digest((OBS/reference['asset']).read_bytes()) != reference['sha256']:
            raise ValueError('Coordinate documentation pin mismatch: '+reference['asset'])
    core = []
    core_sources = []
    for path, data in sources.items():
        if '/canonical-core-' in path:
            core.extend(dict(r, sourceAsset='../'+path) for r in data['records'])
            core_sources.append(snapshot(path, 'Harris / Cantat-Gaudin / OpenNGC canonical integration',
                                         'Pinned catalog releases; source epoch varies by record',
                                         'https://github.com/mattiaverga/OpenNGC',
                                         'OpenNGC CC-BY-SA-4.0; other source terms retained in original canonical provenance'))
    definitions = []
    core_classes = [('GLOBULAR_CLUSTER','Globular clusters'), ('OPEN_CLUSTER','Open clusters'),
                    ('STELLAR_ASSOCIATION','Stellar associations'), ('PLANETARY_NEBULA','Planetary nebulae'),
                    ('HII_REGION','H II regions'), ('NEBULA','Nebulae'), ('REFLECTION_NEBULA','Reflection nebulae'),
                    ('EMISSION_NEBULA','Emission nebulae'), ('DARK_NEBULA','Dark nebulae'),
                    ('GALAXY','NGC / IC and linked galaxies'), ('GALAXY_GROUP','OpenNGC galaxy groups'),
                    ('STAR','OpenNGC stellar entries')]
    for kind, title in core_classes:
        rows = []
        for r in core:
            if r['objectClass'] != kind:
                continue
            source_ra=r['raDeg']
            ra=source_ra%360 if finite(source_ra) and -360<=source_ra<=360 else source_ra
            rows.append(dict(id=r['pcsObjectId'], name=r['canonicalName'], aliases=r.get('aliases', []),
                             raDeg=ra, sourceRaDeg=source_ra, coordinateNormalization='RA modulo 360 degrees; original sourceRaDeg retained',
                             decDeg=r['decDeg'], sourceAsset=r['sourceAsset'],
                             distance=r.get('distance'), distanceUnit=r.get('distanceUnit'),
                             distanceMethod=r.get('distanceMethod'), distanceUncertainty=r.get('distanceUncertainty'),
                             redshift=r.get('redshift'), positionFidelity=r.get('positionFidelity'),
                             positionPrecision=r.get('positionPrecision'), references=r.get('references', []),
                             sourceRecords=r.get('sourceRecords', []), provenance=r.get('provenance', []),
                             **core_coordinate_metadata(r)))
        definitions.append(dict(slug=kind.lower(), title=title, kind='sky', rows=rows, sources=core_sources,
                                credit='Harris; Cantat-Gaudin; OpenNGC (OpenNGC data: CC BY-SA 4.0)',
                                epoch='Native source epochs · no common-epoch propagation', frame='Equatorial catalog directions; source frames and epochs vary',
                                units='RA/Dec degrees', fidelity='OBSERVED / CATALOG', scale='CELESTIAL_SKY',
                                type='CATALOG_SKY_MAP', **{'class':kind},
                                limits=['Catalog positions, not imagery, physical boundaries or a complete census.',
                                        'Distance and angular-size metadata are retained but are not encoded as sky-map depth.',
                                        'ICRS epoch J2015.5 and source J2000 coordinates are retained without propagation; see each record.',
                                        'Linked identities follow the existing canonical cross-ID rules; no proximity joins are added.']))
    compact = [('supernovae','SUPERNOVA','SIMBAD supernova catalog directions','https://simbad.cds.unistra.fr/'),
               ('frb-chime-catalog1','FAST_RADIO_BURST','CHIME/FRB Catalog 1 detections','https://www.chime-frb.ca/catalog'),
               ('pulsars','PULSAR','ATNF pulsar catalog directions','https://www.atnf.csiro.au/research/pulsar/psrcat/'),
               ('neutron-stars','NEUTRON_STAR','ROSAT isolated neutron-star classifications','https://heasarc.gsfc.nasa.gov/W3Browse/rosat/rasscndins.html'),
               ('snr-green-catalog','SUPERNOVA_REMNANT','Green Galactic supernova remnants','https://www.mrao.cam.ac.uk/surveys/snrs/snrs.data.html')]
    for slug, kind, title, url in compact:
        path=f'assets/deep-space/compact-transient/{slug}.json'
        data=sources[path]
        rows=[dict(id=r['id'],name=r['canonicalName'],aliases=r.get('aliases',[]),raDeg=r.get('raDeg'),decDeg=r.get('decDeg'),
                   sourceClass=r.get('sourceClass'),confirmationStatus=r.get('confirmationStatus'),
                   sourceAsset='../'+path,positionPrecision=r.get('positionPrecision'),
                   sourcePositionErrorArcmin=r.get('positionErrorArcmin'),
                   referenceEpoch=r.get('referenceEpoch'),coordinateEpoch=r.get('referenceEpoch'),
                   sourceCoordinateFrame=r.get('coordinateFrame') or ('Equatorial J2000' if str(r.get('referenceEpoch','')).startswith('J2000') else None),
                   sourceFamily=r.get('catalogSource') or data.get('datasetId'),
                   catalogClassification=r.get('catalogClassification'),catalogSourceType=r.get('catalogSourceType'),
                   provenance=r.get('provenance'),references=r.get('references',[])) for r in data['records']]
        terms=data.get('license') or 'Upstream license not declared in pinned snapshot; attribution retained; terms not freshly reverified.'
        epoch=data.get('retrievalDate') or data.get('generatedAt')
        definitions.append(dict(slug=slug,title=title,kind='sky',rows=rows,
                                sources=[snapshot(path,title,epoch,url,terms)], credit=title,
                                epoch='Snapshot '+str(epoch)+' (retrieval, not coordinate epoch)',
                                frame='Equatorial catalog directions; native source reference',units='RA/Dec degrees',
                                sourceMetadata={k:data[k] for k in ['classification','sources','sourceSnapshot','knownLimitations'] if k in data},
                                fidelity='OBSERVED / CATALOG',scale='CELESTIAL_SKY',type='CATALOG_SKY_MAP',**{'class':kind},
                                limits=['Catalog detection directions only; no event image, physical size, distance or trajectory inferred.',
                                        'Different source row IDs are retained even when display names repeat.',
                                        'Retrieval time is not a coordinate epoch; missing per-record epochs remain null and no propagation is applied.',
                                        'Only angular-position fields are admitted; source-specific flux, duration and distance units are not guessed.']))
    path='assets/deep-space/phase-4d/cosmic-web.json'
    cosmic=sources[path]
    contract_path='assets/deep-space/phase-4d/source-contract.json'
    contract=sources[contract_path]
    for kind, key, object_class, title in [('filaments','filaments','FILAMENT_WALL','SDSS DR8 published filament spines'),
                                           ('voids','voids','VOID','BOSS DR12 ZOBOV void centers')]:
        if kind=='filaments':
            rows=[dict(id=f'pcs:filament:tempel2014:{r[0]}',name=f'SDSS Filament {r[0]}',pointCount=r[1],
                       lengthMpcH=r[2],positionsMpcH=r[5]) for r in cosmic[key]]
            if any(len(r['positionsMpcH'])!=r['pointCount'] for r in rows):
                raise ValueError('Filament source point count mismatch')
            if any(r['lengthMpcH'] < 15 for r in rows):
                raise ValueError('Filament selection contract mismatch: expected length >= 15 Mpc/h')
            limits=['Published filament spines in source-native comoving Mpc/h; no independent wall geometry.',
                    'XY is an orthographic display projection. Full source XYZ samples remain in JSON/CSV.',
                    f"Selection: {len(rows):,} of {cosmic['sourceCounts']['sdssFilaments']:,} source filaments, with published length >= 15 Mpc/h; survey gaps are not inferred voids."]
        else:
            rows=[dict(id=f'pcs:void:boss-dr12:{r[0].lower()}:{r[1]}',name=f'BOSS {r[0]} Void {r[1]}',
                       raDeg=r[2],decDeg=r[3],redshift=r[4],positionMpcH=r[13]) for r in cosmic[key]]
            limits=['ZOBOV center markers only; marker size is constant and never encodes a void radius or volume.',
                    'Coordinates retain the source BOSS cosmology and comoving Mpc/h units.',
                    'These are reconstructed catalog centers, not independently observed point sources.']
        for r in rows:
            positions=r.get('positionsMpcH',[r.get('positionMpcH')])
            if any(not isinstance(p,list) or len(p)!=3 or not all(finite(v) for v in p) for p in positions):
                raise ValueError('Invalid source Cartesian coordinate')
        definitions.append(dict(slug=kind,title=title,kind=kind,rows=rows,
                                sources=[snapshot(path,'Tempel et al. 2014 / Mao et al. 2017',cosmic['generatedAt'],
                                                  'https://doi.org/'+('10.1093/mnras/stt2456' if kind=='filaments' else '10.3847/1538-4357/835/2/161'),
                                                  'Published source catalog; citations and original source contract retained'),
                                         snapshot(contract_path,'PCS source-specific SDSS/BOSS coordinate contract',contract['sourceEpoch'],
                                                  'https://doi.org/'+('10.1093/mnras/stt2456' if kind=='filaments' else '10.3847/1538-4357/835/2/161'),
                                                  'Source-contract metadata; original catalog citation and terms apply')],
                                coordinateContract=cosmic['coordinateContract'],sourceContract=contract,
                                credit='Tempel et al. 2014' if kind=='filaments' else 'Mao et al. 2017',
                                epoch='SDSS DR8' if kind=='filaments' else 'BOSS DR12',frame='Observer-centered ICRS Cartesian',
                                units='source-native comoving Mpc/h',fidelity='OBSERVATION-DERIVED RECONSTRUCTION',
                                scale='COSMIC_WEB',type='FILAMENT_SPINE_MAP' if kind=='filaments' else 'VOID_CENTER_MAP',
                                **{'class':object_class},limits=limits))
    built=[emit(d) for d in definitions]
    index={}
    for definition,(obj,product) in zip(definitions,built):
        for row in definition['rows']:
            if definition['kind']=='sky' and not valid_sky(row):
                continue
            if row['id'] in index:
                raise ValueError('Ambiguous record-index identity: '+row['id'])
            index[row['id']]=dict(canonicalObjectId=obj['canonicalObjectId'],productType=product['productType'])
    dump(OUT/'record-index.json',dict(schemaVersion='pcs-demo-record-index-v1',records=index))
    registry=dict(schemaVersion='pcs-demo-catalog-registry-v1',generatedAt=GENERATED,
                  recordIndexPath='output/demo-catalog-v1/record-index.json',
                  physicalScales=[dict(id='CELESTIAL_SKY',label='Catalog Sky · angular positions')],
                  objectClasses=[dict(id=d['class'],label=d['class'].replace('_',' ').title()) for d in definitions],
                  objects=[o for o,p in built],products=[p for o,p in built])
    dump(OUT/'registry.json',registry)
    print(json.dumps({'products':len(built),'sourceRecords':{d['slug']:len(d['rows']) for d in definitions}}))


if __name__=='__main__':
    main()
