(function exposePlanckObservation(global){
  "use strict";
  const BASE="./assets/deep-space/planck/derived/";
  const ASSET_VERSION="smica-pr3-p0-ae68e96";
  const assetUrl=path=>`${path}?v=${ASSET_VERSION}`;
  const H=global.PCSPlanckHealpix;
  const COPY=Object.freeze({
    en:{title:"PLANCK OBSERVATION",cmb:"CMB",frequency:"FREQUENCY",components:"GALACTIC / ASTROPHYSICAL COMPONENTS",cosmology:"COSMOLOGY",temperature:"Temperature",loading:"Loading numerical HEALPix data…",unavailable:"Candidate product is not deployed",observed:"COMPONENT-SEPARATED FROM OBSERVATIONS",masked:"MASKED",inpainted:"INPAINTED / STATISTICALLY RECONSTRUCTED",pixel:"HEALPix pixel",galactic:"Galactic",value:"Numerical value",release:"Release",method:"Method",native:"Native",deployed:"Deployed LOD",display:"DISPLAY STRETCH",warning:"Sky-direction field around the observer. Radial placement at last scattering is model-derived."},
    "zh-TW":{title:"普朗克觀測",cmb:"宇宙微波背景",frequency:"頻率",components:"銀河系／天體物理成分",cosmology:"宇宙學",temperature:"溫度各向異性",loading:"正在載入 HEALPix 數值資料…",unavailable:"候選資料產品尚未部署",observed:"由觀測進行成分分離",masked:"已遮罩",inpainted:"內插／統計重建",pixel:"HEALPix 像素",galactic:"銀河座標",value:"數值",release:"資料釋出",method:"方法",native:"原生",deployed:"部署 LOD",display:"顯示拉伸",warning:"這是以觀測者為中心的天空方向場；最後散射面的徑向位置屬模型推導。"},
    ja:{title:"PLANCK 観測",cmb:"宇宙マイクロ波背景",frequency:"周波数",components:"銀河系／天体物理成分",cosmology:"宇宙論",temperature:"温度異方性",loading:"HEALPix 数値データを読み込み中…",unavailable:"候補プロダクトは未配備です",observed:"観測から成分分離",masked:"マスク済み",inpainted:"インペイント／統計的再構成",pixel:"HEALPix ピクセル",galactic:"銀河座標",value:"数値",release:"リリース",method:"手法",native:"ネイティブ",deployed:"配備 LOD",display:"表示ストレッチ",warning:"観測者中心の空方向フィールドです。最終散乱面の半径配置はモデル導出です。"},
    ko:{title:"PLANCK 관측",cmb:"우주 마이크로파 배경",frequency:"주파수",components:"은하／천체물리 성분",cosmology:"우주론",temperature:"온도 비등방성",loading:"HEALPix 수치 데이터 로드 중…",unavailable:"후보 데이터 제품이 배포되지 않았습니다",observed:"관측에서 성분 분리",masked:"마스킹됨",inpainted:"인페인팅／통계 재구성",pixel:"HEALPix 픽셀",galactic:"은하 좌표",value:"수치",release:"릴리스",method:"방법",native:"원본",deployed:"배포 LOD",display:"표시 스트레치",warning:"관측자 중심 하늘 방향장입니다. 최종 산란면 반지름 배치는 모델 파생입니다."}
  });
  const copy=()=>COPY[global.PCSI18n?.getLanguage?.()]||COPY.en;
  const SAMPLED_ASSET_VERSION="planck-frequency-pr3-24ed90c";
  const sampledAssetUrl=path=>`${path}?v=${SAMPLED_ASSET_VERSION}`;
  const color=(value,min,max)=>{const t=Math.max(0,Math.min(1,(value-min)/Math.max(max-min,1e-30))),r=Math.round(255*Math.min(1,1.5*t)),b=Math.round(255*Math.min(1,1.5*(1-t))),g=Math.round(209*Math.max(0,1-2*Math.abs(t-.5)));return new Cesium.Color(r/255,g/255,b/255,.9);};
  const galacticAngles=vector=>({l:(Math.atan2(vector[1],vector[0])*180/Math.PI+360)%360,b:Math.asin(Math.max(-1,Math.min(1,vector[2])))*180/Math.PI});
  let activeLayer=null;
  const isLittleEndian=()=>new Uint8Array(new Uint16Array([1]).buffer)[0]===1;
  const binaryPath=(layerId,nside,file)=>assetUrl(`${BASE}${layerId}/nside-${nside}/${file}`);
  const POST_PROCESS_SHADER=`
    uniform sampler2D colorTexture;
    uniform sampler2D depthTexture;
    uniform sampler2D planckTexture;
    uniform float planckOpacity;
    in vec2 v_textureCoordinates;
    void main(){
      vec4 sceneColor=texture(colorTexture,v_textureCoordinates);
      float depth=czm_readDepth(depthTexture,v_textureCoordinates);
      vec2 ndc=v_textureCoordinates*2.0-1.0;
      vec4 eye=czm_inverseProjection*vec4(ndc,1.0,1.0);
      vec3 worldDirection=normalize(czm_inverseViewRotation*normalize(eye.xyz/eye.w));
      vec3 galactic=normalize(vec3(
        dot(vec3(-0.0548755604,-0.8734370902,-0.4838350155),worldDirection),
        dot(vec3(0.4941094279,-0.4448296300,0.7469822445),worldDirection),
        dot(vec3(-0.8676661490,-0.1980763734,0.4559837762),worldDirection)
      ));
      float longitude=atan(galactic.y,galactic.x)/6.283185307179586;
      if(longitude<0.0)longitude+=1.0;
      float latitude=asin(clamp(galactic.z,-1.0,1.0))/3.141592653589793+0.5;
      vec4 planck=texture(planckTexture,vec2(longitude,latitude));
      float sky=step(0.999999,depth);
      float alpha=planck.a*planckOpacity*sky;
      out_FragColor=mix(sceneColor,vec4(planck.rgb,1.0),alpha);
    }`;

  class NumericalStore{
    constructor(){this.layer=null;this.temperature=null;this.inpaintedTemperature=null;this.confidence=null;this.inpaintingSupport=null;this.abort=null;}
    async load(layerId,externalSignal){
      this.unload();
      this.abort=new AbortController();
      if(externalSignal)externalSignal.addEventListener("abort",()=>this.abort?.abort(),{once:true});
      const signal=this.abort.signal,response=await fetch(assetUrl(`${BASE}${layerId}/layer.json`),{cache:"no-cache",signal});
      if(!response.ok)throw new Error(`${copy().unavailable} (${response.status})`);
      const layer=await response.json(),spec=layer.numerical,assets=spec.assets;
      const load=async asset=>{const result=await fetch(binaryPath(layerId,spec.nside,asset.file),{cache:"force-cache",signal});if(!result.ok)throw new Error(`Planck numerical asset ${asset.file} (${result.status})`);const buffer=await result.arrayBuffer();if(buffer.byteLength!==asset.bytes)throw new Error(`Planck numerical asset size mismatch: ${asset.file}`);return buffer;};
      const buffers=await Promise.all([load(assets.temperature),load(assets.inpaintedTemperature),load(assets.confidenceMask),load(assets.inpaintingSupportMask)]);
      if(signal.aborted)return null;
      if(!isLittleEndian())throw new Error("Planck float32-le asset requires little-endian runtime");
      this.layer=layer;
      this.temperature=new Float32Array(buffers[0]);
      this.inpaintedTemperature=new Float32Array(buffers[1]);
      this.confidence=new Uint8Array(buffers[2]);
      this.inpaintingSupport=new Uint8Array(buffers[3]);
      for(const values of [this.temperature,this.inpaintedTemperature,this.confidence,this.inpaintingSupport])if(values.length!==spec.npix)throw new Error("Planck HEALPix Npix mismatch");
      return this.debug();
    }
    queryGalactic(lDeg,bDeg){
      if(!this.layer)throw new Error("Planck numerical store is not loaded");
      const spec=this.layer.numerical,pixel=H.ang2pixNest(spec.nside,lDeg,bDeg),nativePixel=H.ang2pixNest(this.layer.native.nside,lDeg,bDeg),confidence=this.confidence[pixel]/255,inpaintingSupport=this.inpaintingSupport[pixel]/255,reconstructedFraction=1-inpaintingSupport;
      return {
        pixel,nativePixel,nside:spec.nside,nativeNside:this.layer.native.nside,
        galacticLongitudeDeg:H.normalizeLongitude(lDeg),galacticLatitudeDeg:H.clampLatitude(bDeg),
        temperatureValue:Number(this.temperature[pixel]),inpaintedTemperatureValue:Number(this.inpaintedTemperature[pixel]),unit:spec.unit,
        confidenceFraction:confidence,inpaintingSupportFraction:inpaintingSupport,reconstructedFraction,
        maskStatus:confidence>=0.999?"INSIDE CONFIDENCE MASK":confidence<=0.001?"OUTSIDE CONFIDENCE MASK":"PARTIAL CONFIDENCE COVERAGE",
        inpaintingStatus:reconstructedFraction<=0.001?"NO INPAINTING SUPPORT LOSS":reconstructedFraction>=0.999?"RECONSTRUCTED / INPAINTED":"PARTIAL INPAINTING SUPPORT",
        release:this.layer.release,product:this.layer.product,productClass:this.layer.productClass,
        scientificFidelity:confidence>=0.999?this.layer.fidelity.temperature:"COMPONENT-SEPARATED VALUE / CONFIDENCE-MASK QUALIFICATION REQUIRED",
        source:this.layer.source,
      };
    }
    queryIcrs(raDeg,decDeg){const galactic=H.icrsToGalactic(raDeg,decDeg);return {...this.queryGalactic(galactic.lDeg,galactic.bDeg),icrsRaDeg:H.normalizeLongitude(raDeg),icrsDecDeg:H.clampLatitude(decDeg)};}
    unload(){this.abort?.abort();this.abort=null;this.layer=null;this.temperature=null;this.inpaintedTemperature=null;this.confidence=null;this.inpaintingSupport=null;}
    debug(){return {loaded:Boolean(this.layer),nside:this.layer?.numerical?.nside||null,npix:this.temperature?.length||0,numericalAssets:this.layer?4:0};}
  }

  class SampledSkyLayer{
    constructor(viewer,radius){this.viewer=viewer;this.radius=radius;this.collection=null;this.layer=null;this.chunks=[];this.abort=null;this.selected=null;this.layerId="cmb-smica-pr3-i_stokes";this.nside=32;activeLayer=this;}
    async load(layerId=this.layerId,nside=this.nside){
      this.unload();this.layerId=layerId;this.nside=nside;this.abort=new AbortController();
      const signal=this.abort.signal,response=await fetch(sampledAssetUrl(`${BASE}${layerId}/layer.json`),{cache:"no-cache",signal});
      if(!response.ok)throw new Error(`${copy().unavailable} (${response.status})`);
      this.layer=await response.json();const level=this.layer.levels.find(item=>item.nside===nside)||this.layer.levels[0];this.nside=level.nside;
      const chunks=await Promise.all(level.chunks.map(async item=>{const result=await fetch(sampledAssetUrl(`${BASE}${layerId}/nside-${level.nside}/${item.file}`),{cache:"force-cache",signal});if(!result.ok)throw new Error(`HEALPix chunk ${item.file} (${result.status})`);return result.json();}));
      if(signal.aborted)return null;
      this.collection=this.viewer.scene.primitives.add(new Cesium.PointPrimitiveCollection());const stretch=this.layer.preview.displayStretch;
      for(const chunk of chunks){for(let index=0;index<chunk.values.length;index++){const value=chunk.values[index];if(value==null)continue;const offset=index*3,vector=chunk.unitVectorsGalactic.slice(offset,offset+3),renderVector=(chunk.unitVectorsIcrs||chunk.unitVectorsGalactic).slice(offset,offset+3),pixel=chunk.startPixel+index;this.collection.add({position:new Cesium.Cartesian3(renderVector[0]*this.radius,renderVector[1]*this.radius,renderVector[2]*this.radius),pixelSize:level.nside>=64?2:3,color:color(value,stretch.min,stretch.max),id:{planckPixel:{pixel,value,vector,nside:level.nside,layer:this.layer}}});}}
      this.chunks=chunks;this.viewer.scene.requestRender();return this.debug();
    }
    inspect(pick){const data=pick?.id?.planckPixel;if(!data)return null;const sky=galacticAngles(data.vector);this.selected={...data,galacticLongitudeDeg:sky.l,galacticLatitudeDeg:sky.b,maskStatus:data.value==null?"MASKED":"VALID",inpaintingStatus:"UNKNOWN_FROM_CURRENT_DERIVED_FIELD"};return this.selected;}
    unload(){this.abort?.abort();this.abort=null;if(this.collection&&!this.collection.isDestroyed?.())this.viewer.scene.primitives.remove(this.collection);this.collection=null;this.layer=null;this.chunks=[];this.selected=null;this.viewer?.scene?.requestRender?.();}
    dispose(){this.unload();}
    debug(){const level=this.layer?.levels?.find(item=>item.nside===this.nside)||null;return {loaded:Boolean(this.collection),layerId:this.layerId,nside:this.nside,total:level?.npix||0,valid:level?.validPixels||0,masked:level?.maskedPixels||0,points:this.collection?.length||0,chunks:this.chunks.length,renderer:"SAMPLED_HEALPIX_POINT_SKY",classification:"PLANCK FREQUENCY MAP",observerCentered:true,displayRadius:this.radius,selectedPixel:this.selected?.pixel??null,scientificStatus:this.layer?.scientificStatus||null};}
  }

  class PlanckLayer{
    constructor(viewer){this.viewer=viewer;this.store=new NumericalStore();this.layer=null;this.stage=null;this.abort=null;this.selected=null;this.layerId="cmb-smica-pr3-i_stokes";this.opacity=0.82;activeLayer=this;}
    async load(layerId=this.layerId){
      this.unload();this.layerId=layerId;this.abort=new AbortController();
      await this.store.load(layerId,this.abort.signal);if(this.abort.signal.aborted)return null;
      this.layer=this.store.layer;
      const textures=this.layer.display.textures,small=global.matchMedia?.("(max-width: 600px)")?.matches,texture=(small?textures.find(item=>item.width===1024):textures.find(item=>item.width===2048))||textures[0];
      this.stage=this.viewer.scene.postProcessStages.add(new Cesium.PostProcessStage({name:"pcs-planck-smica-pr3",fragmentShader:POST_PROCESS_SHADER,uniforms:{planckTexture:assetUrl(`${BASE}${layerId}/display/${texture.file}`),planckOpacity:()=>this.opacity}}));
      this.viewer.scene.requestRender();return this.debug();
    }
    setOpacity(value){this.opacity=Math.max(0,Math.min(1,Number(value)));this.viewer?.scene?.requestRender?.();return this.opacity;}
    queryGalactic(lDeg,bDeg){this.selected=this.store.queryGalactic(lDeg,bDeg);return this.selected;}
    queryIcrs(raDeg,decDeg){this.selected=this.store.queryIcrs(raDeg,decDeg);return this.selected;}
    inspect(){return this.selected;}
    unload(){this.abort?.abort();this.abort=null;if(this.stage&&!this.stage.isDestroyed?.())this.viewer.scene.postProcessStages.remove(this.stage);this.stage=null;this.store.unload();this.layer=null;this.selected=null;this.viewer?.scene?.requestRender?.();}
    dispose(){this.unload();}
    debug(){return {loaded:Boolean(this.stage&&this.layer),layerId:this.layerId,nside:this.layer?.numerical?.nside||null,npix:this.layer?.numerical?.npix||0,renderer:"ONE_POST_PROCESS_ANGULAR_SKY_STAGE",classification:"PLANCK COMPONENT-SEPARATED CMB",observerCentered:true,displayRadius:"CELESTIAL_SKY",primitives:0,selectedPixel:this.selected?.pixel??null,scientificStatus:this.layer?.scientificStatus||null};}
  }

  global.PCSPlanckObservation=Object.freeze({COPY,copy,ASSET_VERSION,SAMPLED_ASSET_VERSION,POST_PROCESS_SHADER,NumericalStore,SampledSkyLayer,PlanckLayer,debugActive:()=>activeLayer?.debug()||null});
})(window);
