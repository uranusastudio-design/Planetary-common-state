// PCS Regional Observatory — local reference areas, independent from frozen layers.
// The radius selects records already returned by the parent API; it is NOT an administrative boundary.
// Static approximate centers are camera/search references, not observations.
(function (root) {
  "use strict";
  const languages = ["en", "zh-TW", "ja", "ko"];
  const i18n = (en, zh, ja, ko) => [en, zh, ja, ko];
  const label = (values, language) => values[languages.includes(language) ? languages.indexOf(language) : 0];
  const topic = {
    quake: i18n("Earthquake", "地震", "地震", "지진"),
    cyclone: i18n("Typhoon", "颱風", "台風", "태풍"),
    rain: i18n("Heavy rain", "豪雨", "大雨", "호우"),
    volcano: i18n("Volcanic activity", "火山活動", "火山活動", "화산 활동"),
    tsunami: i18n("Tsunami alerts", "海嘯警報", "津波警報", "쓰나미 경보"),
    snow: i18n("Snow / snowmelt", "積雪／融雪", "積雪・融雪", "적설·융설"),
    water: i18n("River / reservoir", "河川／水庫", "河川・貯水池", "하천·저수지"),
    coast: i18n("Coastal waters", "沿岸海域", "沿岸海域", "연안 해역"),
    dust: i18n("Yellow dust / air quality", "黃沙／空氣品質", "黄砂・大気質", "황사·대기질"),
    heat: i18n("Urban heat", "都市熱環境", "都市の暑熱", "도시 열환경"),
    slope: i18n("Landslide", "土石流／山崩", "土砂災害", "산사태"),
    blossom: i18n("Cherry blossoms", "櫻花", "桜", "벚꽃"),
    foliage: i18n("Autumn foliage", "紅葉", "紅葉", "단풍"),
    moon: i18n("Moon-viewing culture", "賞月文化", "月見文化", "달맞이 문화"),
  };
  const season = {
    blossom: { name: topic.blossom, note: i18n("Phenology; flowering and full bloom require dated observations.", "物候觀測；開花與滿開需有日期實測資料。", "生物季節。開花・満開には日付付き観測が必要。", "생물계절: 개화·만개는 날짜가 있는 관측이 필요합니다.") },
    foliage: { name: topic.foliage, note: i18n("Phenology; no dates inferred from the season.", "物候觀測；不從季節推定實際變色日期。", "生物季節。季節から実際の紅葉日を推定しない。", "생물계절: 계절로 실제 단풍 날짜를 추정하지 않습니다.") },
    moon: { name: topic.moon, note: {
      taiwan: i18n("Mid-Autumn Festival · lunar calendar, eighth month, fifteenth day.", "中秋節 · 農曆八月十五。", "中秋節 · 旧暦8月15日。", "중추절 · 음력 8월 15일."),
      japan: i18n("Jugoya / Tsukimi · traditional eighth lunar month, fifteenth day.", "十五夜／月見 · 傳統曆八月十五。", "十五夜・お月見 · 旧暦8月15日。", "주고야·쓰키미 · 전통 음력 8월 15일."),
      korea: i18n("Chuseok · lunar calendar, eighth month, fifteenth day.", "秋夕 · 農曆八月十五。", "秋夕（チュソク）· 旧暦8月15日。", "추석 · 음력 8월 15일."),
    } }
  };
  const point = (id, name, lat, lon, radiusKm, topics, seasons = []) => ({ id, name, lat, lon, radiusKm, topics, seasons });
  const regions = {
    taiwan: [
      point("taipei", i18n("Taipei basin", "台北盆地", "台北盆地", "타이베이 분지"), 25.04,121.56,35,["heat","quake","rain","dust"],["moon"]),
      point("yangmingshan",i18n("Yangmingshan / Datun", "陽明山／大屯火山群","陽明山・大屯火山群","양밍산·다툰 화산군"),25.17,121.55,20,["volcano","rain"],["blossom"]),
      point("taoyuan",i18n("Taoyuan / Shihmen Reservoir","桃園／石門水庫","桃園・石門水庫","타오위안·스먼 저수지"),24.82,121.25,35,["water","rain","cyclone"],["moon"]),
      point("taichung",i18n("Taichung","台中","台中","타이중"),24.15,120.67,40,["heat","dust","quake"],["moon"]),
      point("nantou",i18n("Nantou / Sun Moon Lake","南投／日月潭","南投・日月潭","난터우·르웨탄"),23.86,120.91,35,["water","quake","slope"],["blossom","moon"]),
      point("hehuan",i18n("Hehuanshan / Central Range","合歡山／中央山脈","合歓山・中央山脈","허환산·중앙산맥"),24.14,121.28,25,["snow","slope","rain"],["foliage"]),
      point("yushan",i18n("Yushan","玉山","玉山","위산"),23.47,120.96,25,["snow","slope","quake"],[]),
      point("alishan",i18n("Alishan","阿里山","阿里山","아리산"),23.51,120.80,25,["rain","slope"],["blossom","foliage"]),
      point("tainan",i18n("Tainan / Zengwen Reservoir","台南／曾文水庫","台南・曽文水庫","타이난·쩡원 저수지"),23.25,120.51,50,["water","rain","heat"],["moon"]),
      point("kaohsiung",i18n("Kaohsiung","高雄","高雄","가오슝"),22.62,120.30,45,["coast","heat","dust"],["moon"]),
      point("hualien",i18n("Hualien coast","花蓮沿岸","花蓮沿岸","화롄 연안"),23.98,121.61,50,["quake","tsunami","coast","slope"],["moon"]),
      point("taitung",i18n("Taitung coast","台東沿岸","台東沿岸","타이둥 연안"),22.76,121.15,50,["quake","cyclone","coast"],["moon"]),
      point("yilan",i18n("Yilan / Guishan Island","宜蘭／龜山島","宜蘭・亀山島","이란·구이산섬"),24.80,121.94,40,["volcano","cyclone","coast","rain"],["moon"]),
      point("penghu",i18n("Penghu Islands","澎湖群島","澎湖諸島","펑후 제도"),23.57,119.58,40,["coast","cyclone"],["moon"]),
    ],
    japan: [
      point("hokkaido",i18n("Hokkaido / Sapporo","北海道／札幌","北海道・札幌","홋카이도·삿포로"),43.06,141.35,100,["snow","quake"],["blossom","foliage"]),
      point("tohoku",i18n("Tohoku / Sendai","東北／仙台","東北・仙台","도호쿠·센다이"),38.27,140.87,100,["quake","tsunami","snow"],["blossom","foliage"]),
      point("tokyo",i18n("Kanto / Tokyo","關東／東京","関東・東京","간토·도쿄"),35.68,139.65,55,["quake","rain","heat","coast"],["blossom","foliage","moon"]),
      point("fuji",i18n("Mount Fuji","富士山","富士山","후지산"),35.36,138.73,35,["volcano","snow","quake"],["blossom","foliage"]),
      point("noto",i18n("Noto Peninsula","能登半島","能登半島","노토 반도"),37.30,136.90,80,["quake","tsunami","coast"],["foliage"]),
      point("alps",i18n("Japanese Alps / Kamikochi","日本阿爾卑斯山／上高地","日本アルプス・上高地","일본 알프스·가미코치"),36.25,137.63,55,["snow","slope"],["foliage"]),
      point("kyoto",i18n("Kinki / Kyoto","近畿／京都","近畿・京都","긴키·교토"),35.01,135.77,55,["rain","heat"],["blossom","foliage","moon"]),
      point("osaka",i18n("Osaka / Kobe","大阪／神戶","大阪・神戸","오사카·고베"),34.69,135.35,60,["quake","tsunami","coast"],["blossom","moon"]),
      point("hiroshima",i18n("Chugoku / Hiroshima","中國地方／廣島","中国地方・広島","주고쿠·히로시마"),34.39,132.46,75,["rain","coast","slope"],["blossom","foliage"]),
      point("kochi",i18n("Shikoku / Kochi","四國／高知","四国・高知","시코쿠·고치"),33.56,133.53,85,["quake","tsunami","cyclone"],["blossom"]),
      point("aso",i18n("Kyushu / Mount Aso","九州／阿蘇山","九州・阿蘇山","규슈·아소산"),32.88,131.10,40,["volcano","rain","quake"],["foliage"]),
      point("sakurajima",i18n("Kagoshima / Sakurajima","鹿兒島／櫻島","鹿児島・桜島","가고시마·사쿠라지마"),31.59,130.66,45,["volcano","quake","coast"],["blossom"]),
      point("okinawa",i18n("Okinawa / Naha","沖繩／那霸","沖縄・那覇","오키나와·나하"),26.21,127.68,65,["cyclone","coast","tsunami"],["blossom","moon"]),
    ],
    korea: [
      point("seoul",i18n("Seoul / Han River","首爾／漢江","ソウル・漢江","서울·한강"),37.56,126.98,40,["heat","dust","water","rain"],["blossom","foliage","moon"]),
      point("incheon",i18n("Incheon","仁川","仁川","인천"),37.46,126.70,45,["coast","dust","rain"],["moon"]),
      point("gyeonggi",i18n("Gyeonggi / Suwon","京畿道／水原","京畿道・水原","경기도·수원"),37.26,127.03,55,["rain","dust","heat"],["blossom","foliage"]),
      point("seoraksan",i18n("Gangwon / Seoraksan","江原道／雪嶽山","江原道・雪岳山","강원도·설악산"),38.12,128.47,55,["snow","slope","rain"],["foliage"]),
      point("daejeon",i18n("Chungcheong / Daejeon","忠清地區／大田","忠清地方・大田","충청·대전"),36.35,127.38,70,["rain","dust","heat"],["blossom"]),
      point("gwangju",i18n("Jeolla / Gwangju","全羅地區／光州","全羅地方・光州","전라·광주"),35.16,126.85,70,["rain","heat"],["blossom","foliage"]),
      point("daegu",i18n("Gyeongsang / Daegu","慶尚地區／大邱","慶尚地方・大邱","경상·대구"),35.87,128.60,55,["heat","water","rain"],["blossom"]),
      point("gyeongju",i18n("Gyeongju / Pohang","慶州／浦項","慶州・浦項","경주·포항"),35.92,129.29,50,["quake","coast","cyclone"],["blossom","moon"]),
      point("busan",i18n("Busan / Nakdong River","釜山／洛東江","釜山・洛東江","부산·낙동강"),35.18,129.07,55,["coast","cyclone","water"],["moon"]),
      point("jinhae",i18n("Jinhae","鎮海","鎮海","진해"),35.15,128.66,25,["coast","rain"],["blossom"]),
      point("jeju",i18n("Jeju / Hallasan","濟州島／漢拏山","済州島・漢拏山","제주·한라산"),33.36,126.53,50,["volcano","snow","cyclone","coast"],["blossom","foliage","moon"]),
      point("ulleung",i18n("Ulleung Island","鬱陵島","鬱陵島","울릉도"),37.49,130.90,30,["volcano","coast","snow"],["foliage"]),
    ],
  };
  for (const items of Object.values(regions)) {
    for (const p of items) {Object.freeze(p.name);Object.freeze(p.topics);Object.freeze(p.seasons);Object.freeze(p);}
    Object.freeze(items);
  }
  Object.freeze(regions);
  const parentOf = id => id==="taiwan_festivals"?"taiwan":id==="japan_seasons"?"japan":id;
  const profilesFor = id => Object.hasOwn(regions,parentOf(id)) ? regions[parentOf(id)] : [];
  const coord = x => {
    const p = x?.coordinates || x;
    const lat = p?.latitude ?? p?.lat, lon = p?.longitude ?? p?.lon;
    return typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat)<=90 && Math.abs(lon)<=180 ? {lat,lon} : null;
  };
  function distanceKm(a,b) {
    const p=coord(a), q=coord(b);
    if (!p || !q) return Infinity;
    const rad=Math.PI/180, dlat=(q.lat-p.lat)*rad, dlon=(q.lon-p.lon)*rad;
    const h=Math.sin(dlat/2)**2+Math.cos(p.lat*rad)*Math.cos(q.lat*rad)*Math.sin(dlon/2)**2;
    return 6371.0088*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
  }
  const near = (rows, p) => (Array.isArray(rows) ? rows : []).filter(r => distanceKm(r,p)<=p.radiusKm).sort((a,b)=>distanceKm(a,p)-distanceKm(b,p));
  // Never promote a missing, stale-country or failed response into a measurement.
  function localData(regionId, p, payload) {
    if (!p || payload?.profile_id !== regionId || !profilesFor(regionId).includes(p)) return null;
    const q=payload.earthquakes, w=payload.weather, c=payload.coastal;
    return {
      quakeStatus:q?.status || "UNAVAILABLE", quakeScope:q?.scope_label || q?.source || "", quakeSource:q?.source || "", quakeRetrieved:q?.retrieved_at, truncated:q?.truncated===true,
      quakes:q?.status==="AVAILABLE" ? near(q.events,p) : [],
      observedStatus:w?.observed_status || "UNAVAILABLE",
      stations:["LIVE","STALE"].includes(w?.observed_status) ? near(w?.observed,p).filter(s=>s.provenance?.data_class==="OBSERVED"&&s.observation_time&&s.station?.id) : [],
      forecastPoint:distanceKm(w?.observation_point,p)<=p.radiusKm ? w.observation_point : null,
      forecast:distanceKm(w?.observation_point,p)<=p.radiusKm ? (w?.forecast || []).filter(x=>x.data_class==="FORECAST" && x.status==="AVAILABLE" && typeof x.value==="number" && Number.isFinite(x.value)) : [],
      modelTimezone:w?.model_timezone,
      coastalStatus:c?.status || "UNAVAILABLE", ports:near(c?.stations,p),
      seasonal:Array.isArray(payload.seasonal)?payload.seasonal:[], retrieved:payload.retrieved_at
    };
  }
  const words = {
    title:i18n("Local observation area","地方觀測區域","地方観測エリア","지역 관측 구역"),
    all:i18n("Country overview","全區概覽","全域の概要","전체 지역 개요"),
    focus:i18n("Focus globe","定位地球","地球上に表示","지구에서 보기"),
    focusUnavailable:i18n("Earth viewer unavailable","地球視圖不可用","地球ビューを利用できません","지구 뷰어를 사용할 수 없습니다"),
    focusDone:i18n("Globe focus requested","已要求定位地球","地球の位置表示を要求しました","지구 위치 표시 요청"),
    choice:i18n("Choose a local reference area.","請選擇地方觀測區域。","地方観測エリアを選択してください。","지역 관측 구역을 선택하세요."),
    radius:i18n("Search radius (not an administrative boundary)","資料搜尋半徑（非行政邊界）","検索半径（行政境界ではない）","검색 반경(행정 경계 아님)"),
    parent:i18n("Original country panel and layers below retain their original scope. This section only filters records already returned for the selected parent profile.","下方既有面板與圖層仍為原區域範圍；本區僅篩選上層已回傳資料。","下の既存パネルとレイヤーは元の範囲のまま。本欄は親プロファイルの取得済みデータのみを絞り込みます。","아래 기존 패널과 레이어는 원래 범위를 유지합니다. 이 구역은 상위 프로필에서 받은 자료만 필터링합니다."),
    themes:i18n("Local observation topics","地方觀測主題","地方観測テーマ","지역 관측 주제"),
    reference:i18n("REFERENCE TOPIC · no local feed verified","參考主題 · 地方資料源待驗證","参考項目・地域データ未確認","참고 주제 · 지역 자료 미검증"),
    data:i18n("Records in local search radius","搜尋半徑內的觀測資料","検索半径内の観測データ","검색 반경 내 관측 자료"),
    pending:i18n("Waiting for current parent response; no local values shown.","等待目前上層資料回傳；不顯示地方數值。","親データ待ち。地域の数値は表示しません。","현재 상위 응답을 기다리는 중이며 지역 수치는 표시하지 않습니다."),
    unavailable:i18n("Unavailable / no verified matching data","不可用／無符合條件的已驗證資料","利用不可・該当する確認済みデータなし","사용 불가 / 검증된 일치 자료 없음"),
    noMatches:i18n("No records in returned source window; not evidence of no events.","回傳資料範圍內無符合記錄；不代表沒有事件。","取得済み範囲に該当記録なし。事象がないという意味ではない。","반환 자료 범위에 일치 기록 없음. 사건이 없다는 뜻은 아닙니다."),
    truncated:i18n("Parent source truncated; counts are incomplete.","上層來源有截斷；筆數不完整。","親データが切り詰められており、件数は不完全。","상위 자료가 잘려 건수가 불완전합니다."),
    stations:i18n("Official weather stations","官方氣象測站","公式気象観測所","공식 기상 관측소"),
    forecast:i18n("Model forecast at parent reference point","上層參考點的模型預報","親基準点のモデル予報","상위 기준점 모델 예보"),
    season:i18n("Seasonal & civilization","季節與文明","季節と文明","계절과 문명"),
    calendar:i18n("CALENDAR REFERENCE · not a lunar phase observation","曆法參考 · 非月相觀測","暦の参考・月相観測ではない","달력 참고 · 달 위상 관측 아님"),
    phenology:i18n("NOT CONNECTED · no local phenology observations","未接通 · 無地方物候實測","未接続・地域の生物季節観測なし","미연결 · 지역 생물계절 관측 없음"),
    inherited:i18n("Parent seasonal metadata (not local observation)","上層季節資料（非地方實測）","親の季節メタデータ（地域観測ではない）","상위 계절 메타데이터(지역 관측 아님)"),
    more:i18n("Showing up to 5 matching records per source.","每個來源最多顯示 5 筆符合記錄。","各データ源の該当記録を最大5件表示。","자료원별 일치 기록을 최대 5건 표시."),
    countryScope:i18n("Source coverage and time windows are inherited; this is not a complete local census.","資料涵蓋與時間範圍沿用原來源；不是地方完整普查。","データの範囲と期間は元の情報源に従い、完全な地域調査ではありません。","자료 범위와 시간 창은 원본을 따르며 전체 지역 전수조사가 아닙니다."),
  };
  function mount(rootEl, bridge) {
    if (!rootEl || rootEl.querySelector("#pcs-local-region")) return null;
    const d=rootEl.ownerDocument, el=(tag,cls,txt)=>{const x=d.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x;};
    const panel=el("section","regional-observation-section"); panel.id="pcs-local-region"; panel.style.minWidth="0"; panel.style.overflowWrap="anywhere"; panel.setAttribute("data-live-context","");
    const heading=el("h3"); heading.id="pcs-local-region-title"; panel.setAttribute("aria-labelledby",heading.id);
    const select=el("select","region-selector"); select.id="pcs-local-region-select"; select.setAttribute("aria-labelledby",heading.id);
    const focus=el("button","framework-button"); focus.type="button"; focus.style.marginTop="0.45rem";
    const focusStatus=el("p","panel-note"); focusStatus.setAttribute("role","status");
    const content=el("div"); content.id="pcs-local-region-content"; content.setAttribute("aria-live","polite");
    panel.append(heading,select,focus,focusStatus,content);
    const anchor=rootEl.querySelector("#regional-suggestions"); anchor ? anchor.after(panel) : rootEl.prepend(panel);
    let selectedId="", lastParent=null, lastLanguage=null, prevPayload=null, lastStatus=null, lastVisible=null;
    const line=(title,detail)=>{const p=el("p","regional-status-line");p.append(el("strong",null,title),d.createTextNode(detail || "—"));return p;};
    const metric=(m)=>m && typeof m.value==="number" && Number.isFinite(m.value) ? `${m.value} ${m.unit || ""}` : null;
    function sync(force=false) {
      const state=bridge.state(), lang=state.language||"en", w=k=>label(words[k],lang), parent=state.regionId, list=profilesFor(parent);
      const visible=Boolean(list.length && state.live && state.earth);
      panel.hidden=!visible; focus.disabled=!selectedId || !visible;
      if(!visible) {lastVisible=false;return;}
      if (parent!==lastParent) { selectedId=""; focusStatus.textContent=""; }
      const changed=parent!==lastParent || lang!==lastLanguage;
      if (changed) {
        heading.textContent=w("title");
        select.replaceChildren(el("option",null,w("all")),...list.map(p=>{const o=el("option",null,label(p.name,lang));o.value=p.id;return o;}));
        select.options[0].value=""; select.value=selectedId;focus.textContent=w("focus");
      }
      if (!force&&!changed&&lastVisible&&prevPayload===state.payload&&lastStatus===state.status) return;
      lastParent=parent;lastLanguage=lang;prevPayload=state.payload;lastStatus=state.status;lastVisible=true;
      const p=list.find(x=>x.id===selectedId); focus.disabled=!p; focus.hidden=!p;
      const rows=[el("p","panel-note",w("parent"))];
      if(!p){
        rows.push(el("p","panel-note",w("choice")),el("h3",null,w("season")));
        const country=parentOf(parent);
        rows.push(line(label(topic.blossom,lang),w("phenology")),line(label(topic.foliage,lang),w("phenology")),line(label(topic.moon,lang),w("calendar")),el("p","panel-note",label(season.moon.note[country],lang)));
        const parentSeasonal=state.payload?.profile_id===parent ? state.payload.seasonal : [];
        for(const item of parentSeasonal||[])rows.push(line(w("inherited"),`${item.name} · ${item.status} · ${item.data_status}`));
        content.replaceChildren(...rows);return;
      }
      rows.unshift(el("h3",null,label(p.name,lang)),el("p","panel-note",`${p.lat.toFixed(2)}°, ${p.lon.toFixed(2)}° · ${w("radius")}: ${p.radiusKm} km`));
      rows.push(el("h3",null,w("themes")));
      const data=localData(parent,p,state.payload);
      for(const t of p.topics) {
        // Only assert local data availability for the locally filtered feeds below.
        const hasData=t==="quake"&&data?.quakes.length>0 || t==="coast"&&data?.ports.some(s=>s.status==="AVAILABLE");
        rows.push(line(label(topic[t],lang),hasData ? w("data") : w("reference")));
      }
      rows.push(el("h3",null,w("data")),el("p","panel-note",w("countryScope")));
      if(!data) rows.push(line(state.status==="UNAVAILABLE"?"UNAVAILABLE":"LOADING",state.status==="UNAVAILABLE"?w("unavailable"):w("pending")));
      else {
        rows.push(line(label(topic.quake,lang),`${data.quakeStatus} · ${data.quakeScope} · ${data.quakeSource} · ${data.quakeRetrieved||"—"}`));
        if(data.quakeStatus==="AVAILABLE"){
          rows.push(line(String(data.quakes.length),data.quakes.length?w("more"):w("noMatches")));
          if(data.truncated)rows.push(el("p","panel-note",w("truncated")));
          for(const q of data.quakes.slice(0,5))rows.push(line(`M${q.magnitude??"—"} · ${q.place||"—"}`,`${q.depth_km??"—"} km · ${q.time||"—"} · ${q.source||data.quakeSource} · ${q.magnitude_type||"—"}`));
        }
        rows.push(line(w("stations"),`${data.observedStatus} · ${data.stations.length?data.stations.length+" · "+w("more"):w("unavailable")}`));
        for(const s of data.stations.slice(0,5)){
          const m=[["T",s.temperature],["RH",s.relative_humidity],["Wind",s.wind_speed],["Rain",s.rainfall]].filter(([,v])=>metric(v)).map(([k,v])=>k+" "+metric(v)).join(" · ");
          rows.push(line(s.station?.name||s.station?.id||"—",`${m||w("unavailable")} · ${s.provider||"—"} / ${s.dataset||"—"} · ${s.observation_time||"—"} · retrieved ${s.retrieved_at||"—"} · ${s.quality||"—"} · ${data.observedStatus}`));
        }
        rows.push(line(w("forecast"),data.forecast.length?`${data.forecastPoint.name} · ${data.modelTimezone||"—"} · FORECAST`:w("unavailable")));
        for(const m of data.forecast.filter(x=>["temperature_2m","precipitation","snowfall","wind_speed_10m","pm2_5"].includes(x.key)))
          rows.push(line(m.label,`${metric(m)} · ${m.valid_time||"—"} · ${m.provider||"—"} · ${m.data_class} · ${m.quality||"—"} · retrieved ${m.retrieval_time||"—"} · ${m.uncertainty||"—"}`));
        rows.push(line(label(topic.coast,lang),`${data.coastalStatus} · ${data.ports.length?data.ports.length+" · "+w("more"):w("unavailable")}`));
        for(const s of data.ports.slice(0,5)){
          rows.push(line(s.name,`${s.status} · ${s.authority||"—"} · ${s.observation_time||"—"}`));
          for(const m of [s.wave_height,s.sea_surface_temperature,s.modelled_sea_level].filter(x=>x?.data_class==="FORECAST"&&x.status==="AVAILABLE"&&metric(x)))
            rows.push(line(m.label,`${metric(m)} · ${m.data_class} · ${m.provider} · ${m.valid_time||"—"} · ${m.uncertainty||"—"}`));
        }
      }
      if(p.seasons.length){
        rows.push(el("h3",null,w("season")));
        for(const s of p.seasons){
          const v=season[s]; rows.push(line(label(v.name,lang),s==="moon"?w("calendar"):w("phenology")));
          rows.push(el("p","panel-note",label(s==="moon"?v.note[parentOf(parent)]:v.note,lang)));
          const names={blossom:"Sakura Tracker",foliage:"Autumn foliage",moon:"Mid-Autumn Moon Observatory"};
          const inherited=data?.seasonal.find(x=>x.name===names[s]);
          if(inherited)rows.push(line(w("inherited"),`${inherited.name} · ${inherited.status} · ${inherited.data_status}`));
        }
      }
      content.replaceChildren(...rows);
    }
    select.addEventListener("change",()=>{selectedId=select.value;focusStatus.textContent="";sync(true);});
    focus.addEventListener("click",()=>{
      const state=bridge.state();const p=profilesFor(state.regionId).find(x=>x.id===selectedId);
      const ok=Boolean(p&&state.live&&state.earth&&bridge.focus(p));
      focusStatus.textContent=label(words[ok?"focusDone":"focusUnavailable"],state.language||"en");
    });
    sync(true);return { sync, panel, select };
  }
  const api={regions,profilesFor,parentOf,distanceKm,localData,mount};
  if (typeof module==="object"&&module.exports) module.exports=api;
  if(!root?.document)return;
  root.PCSLocalRegions=Object.freeze(api);
  // Bridge reads existing app state and calls the existing Earth camera API only.
  // No new requests; no mutations to parent profiles, frozen layers or Cesium entities.
  const bridge={
    state:()=>{try{return {regionId:activeRegionId,payload:activeRegionalObservation,live:pcsSystemMode==="LIVE",earth:root._pcsGeoRuntime?.isEarth()&&root.PCSEarthRenderOwnership?.isActive(),language:root.PCSI18n?.getLanguage()||"en",status:root.document.querySelector("#regional-observation-status")?.textContent};}catch{return {regionId:"global",live:false,earth:false};}},
    focus:p=>root._pcsGeoRuntime?.flyTo(p.lat,p.lon,Math.max(90000,p.radiusKm*6500))===true
  };
  const mounted=mount(root.document.querySelector("#regional-observation-panel"),bridge);
  if(mounted){
    const sync=()=>mounted.sync();
    const observer=new MutationObserver(sync);
    for(const id of ["regional-observation-title","regional-observation-status","regional-hazards","regional-weather","regional-seasonal","observatory-view-title","celestial-target-status","observatory-mode-status","history-mode-indicator"]){
      const target=root.document.getElementById(id);if(target)observer.observe(target,{childList:true,subtree:true,characterData:true,attributes:id==="regional-observation-status"});
    }
    observer.observe(root.document.body,{attributes:true,attributeFilter:["data-pcs-system-mode","class"]});
    const shell=root.document.getElementById("pcs-earth-viewer-shell");
    if(shell)observer.observe(shell,{attributes:true,attributeFilter:["hidden","class","style"]});
    root.document.addEventListener("change",()=>queueMicrotask(sync));
    root.addEventListener("pcs:languagechange",()=>queueMicrotask(sync));
  }
})(typeof window==="object"?window:null);
