const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");

const source=fs.readFileSync(`${__dirname}/unified-object-card.js`,"utf8"),manager=fs.readFileSync(`${__dirname}/deep-space.js`,"utf8"),html=fs.readFileSync(`${__dirname}/index.html`,"utf8");
const window={};vm.runInNewContext(source,{window,Object,Number,String,Math});const cards=window.PCSUnifiedObjectCard;
vm.runInNewContext(fs.readFileSync(`${__dirname}/canonical-catalog-layer.js`,"utf8"),{window,Object,Number,String,Math,Set,Map});

test("the unified model preserves the complete reusable Phase 4 contract",()=>{
  const model=cards.normalize({id:"test",canonicalName:"Test",aliases:[],catalogIds:[],dataSources:[],references:[],knownLimitations:[]});
  for(const key of ["id","canonicalName","localizedName","aliases","objectType","parentStructure","catalogIds","coordinates","coordinateFrame","distance","distanceType","distanceUncertainty","redshift","velocity","physicalSize","mass","memberCount","membership","survey","release","observationStatus","reconstructionStatus","orbitalData","epoch","astrometry","scientificFidelity","dataSources","dataStatus","visualizationStatus","references","knownLimitations"])assert.ok(Object.hasOwn(model,key),key);
  assert.equal(model.redshift,null);
  assert.equal(model.dataStatus,"Unavailable");
});

test("canonical compact cards expose position fidelity in the primary state",()=>{
  const angular=cards.canonical({pcsObjectId:"xrb:1",canonicalName:"1H 1253-761",aliases:[],objectClass:"X_RAY_BINARY",sourceRecords:[],positionFidelity:"POSITION_ANGULAR_ONLY",focusCapability:"FOCUS_DATA_NOT_YET_DEPLOYED"});
  assert.match(angular.distance,/ANGULAR POSITION ONLY/);
  assert.match(angular.distance,/UNKNOWN \/ NOT APPLIED/);
  assert.match(angular.dataStatus,/POSITION_ANGULAR_ONLY/);
  const dm=cards.canonical({pcsObjectId:"psr:1",canonicalName:"PSR TEST",aliases:[],objectClass:"PULSAR",sourceRecords:[],distance:2,distanceUnit:"kpc",distanceMethod:"DM_BASED",positionFidelity:"POSITION_3D_MODEL_DERIVED",focusCapability:"FOCUS_READY"});
  assert.match(dm.distanceType,/POSITION_3D_MODEL_DERIVED/);
  assert.match(dm.dataStatus,/DM_BASED/);
});

test("canonical cards distinguish coordinate frame, epoch, equinox, and precision",()=>{
  const unknown=cards.canonical({pcsObjectId:"unknown",canonicalName:"Unknown frame",objectClass:"STAR",positionPrecision:"CATALOG_MEAN",raDeg:1,decDeg:2});
  assert.equal(unknown.coordinateFrame,null);
  assert.equal(unknown.epoch,null);
  assert.ok(unknown.knownLimitations.includes("Source position precision: CATALOG_MEAN"));
  const explicit=cards.canonical({pcsObjectId:"explicit",canonicalName:"Explicit frame",objectClass:"STAR",coordinateFrame:"ICRS",referenceEpoch:"J2015.5",coordinateEquinox:"J2000",positionPrecision:"SUBARCSEC"});
  assert.equal(explicit.coordinateFrame,"ICRS");
  assert.equal(explicit.epoch,"J2015.5");
  assert.ok(explicit.knownLimitations.some(value=>value.includes("equinox: J2000")&&value.includes("not an observation epoch")));
});

test("actual Gaia open-cluster and Harris records retain their different time references",()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,"assets/deep-space/canonical-search/derived/manifest.json"),"utf8"));
  const rows=manifest.segments.CORE_P0.shards.flatMap(shard=>JSON.parse(fs.readFileSync(path.join(__dirname,shard.path),"utf8")).records);
  const open=cards.canonical(rows.find(row=>row.pcsObjectId==="pcs:open-cluster:ngc7789"));
  const globular=cards.canonical(rows.find(row=>row.pcsObjectId==="pcs:globular-cluster:ngc104"));
  assert.equal(open.coordinateFrame,"ICRS");
  assert.equal(open.epoch,"J2015.5");
  assert.match(globular.coordinateFrame,/Equatorial/);
  assert.equal(globular.epoch,null,"Harris J2000 equinox is not a measurement epoch");
  assert.ok(globular.knownLimitations.some(value=>value.includes("Coordinate equinox: J2000")));
});

test("a source candidate remains a candidate without a fabricated distance or rendered-sky claim",()=>{
  const bundle=JSON.parse(fs.readFileSync(path.join(__dirname,"assets/deep-space/compact-transient/neutron-stars.json"),"utf8"));
  const candidate=bundle.records.find(row=>row.confirmationStatus==="CANDIDATE");
  assert.ok(candidate,"the real HEASARC snapshot contains a candidate");
  const model=cards.canonical({pcsObjectId:candidate.id,canonicalName:candidate.canonicalName,objectClass:"NEUTRON_STAR",raDeg:candidate.raDeg,decDeg:candidate.decDeg,sourceRecords:[candidate],positionFidelity:"POSITION_ANGULAR_ONLY",focusCapability:"FOCUS_DATA_NOT_YET_DEPLOYED",rendererPresent:true});
  assert.equal(model.id,candidate.id);
  assert.match(model.observationStatus,/CANDIDATE/);
  assert.match(model.dataStatus,/CANDIDATE/);
  assert.equal(model.epoch,candidate.referenceEpoch);
  assert.match(model.distance,/UNKNOWN \/ NOT APPLIED/);
  assert.doesNotMatch(model.visualizationStatus,/ANGULAR SKY PROJECTION|FOCUS EXISTS/);
  assert.match(model.visualizationStatus,/physical 3D focus unavailable/);
});

test("canonical catalog metadata does not borrow Solar System freshness",()=>{
  window.PCSSolarSystemSyncStatus={lastSuccessfulSynchronization:"2026-11-16T00:00:00Z"};
  try {
    const unknown=cards.canonical({pcsObjectId:"unknown",canonicalName:"Catalog snapshot",objectClass:"STAR",sourceRecords:[]});
    const dated=cards.canonical({pcsObjectId:"dated",canonicalName:"Dated catalog",objectClass:"STAR",provenance:[{sourceSnapshot:"2020-09-28",retrievedAt:"2026-10-22T02:26:07Z"}],sourceRecords:[]});
    assert.equal(unknown.lastUpdated,null);
    assert.equal(dated.lastUpdated,"2026-10-22T02:26:07Z");
    assert.equal(dated.release,"2020-09-28");
    assert.equal(cards.normalize({id:"unchanged",canonicalName:"Existing adapter"}).lastUpdated,"2026-11-16T00:00:00Z","other adapters retain their existing contract");
  } finally { delete window.PCSSolarSystemSyncStatus; }
});

test("approved data statuses remain distinct and missing values are unavailable",()=>{
  assert.equal(cards.status("catalog-observation"),"Catalog observation");
  assert.equal(cards.status("ephemeris-derived"),"JPL ephemeris");
  assert.equal(cards.status("approximate"),"Orbital-element approximation");
  assert.equal(cards.status("observation-based reconstruction"),"Observation-based reconstruction");
  assert.equal(cards.status("representative visualization"),"Representative visualization");
  assert.equal(cards.status(null),"Unavailable");
});

test("solar, nearby, Phase 3 and reconstruction adapters do not fabricate missing data",()=>{
  const earth=cards.solar({id:"earth",name:"Earth",type:"planet",parentBodyId:"sun",naifId:399,radiusKm:6371,coordinateFrame:"J2000",dataStatus:"approximate",visualizationStatus:"representative visualization",uncertainty:"bounded",orbit:{periapsisKm:1,apoapsisKm:2,inclinationDeg:0,dataSource:"JPL"},orbitalPeriodDays:365,ephemerisSource:"https://ssd.jpl.nasa.gov"},{epoch:"J2000",positionAu:[1,0,0],dataStatus:"ephemeris-derived",source:"JPL"},"zh-TW");
  const proxima=cards.nearby({id:"p",source_id:"5853498713190525696",primaryName:"Proxima Centauri",aliases:[],objectType:"star",distancePc:1.3,radial_velocity:null,sourceCatalog:"Gaia"});
  const m31=cards.phase3({id:"m31",canonicalName:"Andromeda",aliases:["M31"],objectType:"galaxy",sourceId:"M31",distanceKpc:780,dataStatus:"catalog-observation",visualizationStatus:"representative marker",sourceCatalog:"McConnachie 2012"},"local-group");
  const arm=cards.reconstruction("Per");
  const group=cards.phase4({id:"g",canonicalName:"M81 Group",aliases:[],objectType:"Galaxy Group",parentStructure:"Nearby Universe",catalogIds:["PGC 28630"],distanceMpc:3.65,distanceConvention:"CF3 aggregate",distanceUncertaintyPercent:3,galacticLongitudeDeg:142,galacticLatitudeDeg:41,supergalacticLongitudeDeg:40,supergalacticLatitudeDeg:1,memberCount:41,membershipConfidence:"Catalog assignment",sourceEpoch:"J2000",sourceFrame:"Supergalactic",sourceCatalog:"Kourkchi & Tully 2017",sourceDoi:"10.3847/1538-4357/aa76db",dataStatus:"Catalog Observation",supergalacticCartesianMpc:[1,2,3]});
  assert.equal(earth.localizedName,"地球");
  assert.equal(earth.dataStatus,"JPL ephemeris");
  assert.equal(proxima.velocity,null);
  assert.ok(proxima.knownLimitations.some(value=>value.includes("Radial velocity unavailable")));
  assert.equal(m31.dataStatus,"Catalog observation");
  assert.equal(arm.dataStatus,"Observation-based reconstruction");
  assert.equal(arm.redshift,null);
  assert.equal(group.distanceType,"CF3 aggregate");
  assert.equal(group.memberCount,41);
});

test("reconstructed Galactic coordinates disclose navigation anchors without false decimals",()=>{
  const galaxy=cards.phase3({id:"milky-way:galaxy",canonicalName:"Milky Way",aliases:["MW"],objectType:"galaxy",scientificFidelityLevel:"C",galactocentricCartesianKpc:[0,0,0],dataStatus:"observation-derived",visualizationStatus:"model-derived structure"},"milky-way");
  const sun=cards.phase3({id:"milky-way:sun",canonicalName:"Sun",aliases:["Sol"],objectType:"star",scientificFidelityLevel:"B",galactocentricCartesianKpc:[-8.178,0,0.0208],dataStatus:"adopted-reference measurement"},"milky-way");
  assert.match(galaxy.coordinates,/navigation anchor ≈\[0\.00, 0\.00, 0\.00\] kpc/);
  assert.match(sun.coordinates,/\[-8\.178, 0\.000, 0\.021\] kpc/);
  assert.doesNotMatch(galaxy.coordinates,/0\.0000/);
});

test("all four languages expose exact card labels",()=>{
  const expected={en:["Official name","Focus","Close object card","Unavailable"],"zh-TW":["正式名稱","聚焦","關閉天體字卡","無資料"],ja:["正式名称","フォーカス","天体カードを閉じる","利用不可"],ko:["공식 명칭","초점 맞추기","천체 카드 닫기","사용 불가"]};
  for(const [language,values] of Object.entries(expected))assert.deepEqual([cards.COPY[language].name,cards.COPY[language].focus,cards.COPY[language].close,cards.COPY[language].unavailable],values);
});

test("all four languages expose exact astrometry metadata labels",()=>{
  const expected={en:["Source","Catalog Release","Reference Epoch","Display Epoch","Position Mode","Proper-motion propagated","3D Velocity","Complete","Incomplete","Tangential propagation available","Next Catalog","Expected"],"zh-TW":["來源","星表發布","參考曆元","顯示曆元","位置模式","已傳播自行","三維速度","完整","不完整","可進行切向傳播","下一版星表","預計"],ja:["ソース","カタログ公開","基準元期","表示元期","位置モード","固有運動を伝播","3次元速度","完全","不完全","接線方向の伝播が利用可能","次期カタログ","予定"],ko:["출처","카탈로그 공개","기준 역기점","표시 역기점","위치 모드","고유 운동 전파","3D 속도","완전","불완전","접선 방향 전파 가능","다음 카탈로그","예정"]};
  const keys=["source","catalogRelease","referenceEpoch","displayEpoch","positionMode","properMotionPropagated","velocity3d","complete","incomplete","tangential","nextCatalog","expected"];
  for(const [language,values] of Object.entries(expected))assert.deepEqual(keys.map(key=>cards.COPY[language][key]),values);
});

test("the card reuses selection, language, focus, Escape, and safe links",()=>{
  assert.match(html,/unified-object-card\.js/);
  assert.match(manager,/ObjectCard\.solar/);
  assert.match(manager,/ObjectCard\.nearby/);
  assert.match(manager,/ObjectCard\.phase3/);
  assert.match(manager,/ObjectCard\.reconstruction/);
  assert.match(manager,/ObjectCard\.phase4/);
  assert.match(manager,/function focusSelectedObject\(options=\{\}\)/);
  assert.match(manager,/data-object-card-focus/);
  assert.match(manager,/event\.key==="Escape"[\s\S]*closeObjectCard/);
  assert.doesNotMatch(source,/fetch\(|XMLHttpRequest/);
  assert.match(source,/noopener noreferrer/);
  assert.doesNotMatch(manager,/objectSelectionStore|selectedObjectStore/);
});

test("Milky Way cards preserve motion evidence behind four compact information groups",()=>{
  const base=cards.phase3({id:"milky-way:sun",canonicalName:"Sun",aliases:["Sol"],objectType:"star",scientificFidelityLevel:"B",galactocentricCartesianKpc:[-8.178,0,0.0208],dataStatus:"adopted-reference measurement"},"milky-way");
  const motion={motionClass:"model-integrated",displayEpoch:"Observation Epoch + 10 Myr",velocitySource:"Eilers et al. 2019",integrationMethod:"axisymmetric-differential-circular-rotation",validityRange:"5–25 kpc",modelVersion:"1.0.0"};
  const model=cards.withMotion(base,motion);
  assert.deepEqual({...model.motion},motion);
  for(const language of ["en","zh-TW","ja","ko"]){
    const group=cards.GROUP_COPY[language];
    for(const key of ["primary","scientific","provenance","limitations","motionClass","modelEpoch","velocitySource","integrationMethod","validityRange","modelVersion"])assert.ok(group[key],`${language}:${key}`);
  }
  assert.match(source,/expandedGroups\.has\(key\)/);
  assert.match(source,/appendGroup\("primary",groupCopy\.primary,primary,true\)/);
  assert.match(source,/appendGroup\("scientific",groupCopy\.scientific,scientific\)/);
  assert.match(source,/appendGroup\("provenance",groupCopy\.provenance,provenance\)/);
  assert.match(source,/appendGroup\("limitations",groupCopy\.limitations,limitations\)/);
  assert.match(source,/details\.className="deep-space-card-group"/);
});
