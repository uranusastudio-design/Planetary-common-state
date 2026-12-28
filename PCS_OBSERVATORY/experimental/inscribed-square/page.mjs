export const SCENES = { 'fourth-point': ['The fourth point', '第四個點'], 'one-circle': ['One circle', '一個圓'], mountain: ['Mountains', '山'], moon: ['The Moon', '月球'], mars: ['Mars', '火星'], earth: ['The Earth', '地球'], sun: ['The Sun', '太陽'], distant: ['A distant dot', '遠方的光點'], photo: ['Your own photo', '放你的照片'] };
export const TITLE = ['Is there a square on every loop? | PCS', '隨便畫一圈，一定找得到正方形嗎？ | PCS'];

if (typeof document !== 'undefined') {
  const root = document.documentElement; const frame = document.getElementById('scene');
  let lang = /[?&]lang=(zh|en)/.exec(location.search)?.[1] ?? (/^zh/i.test(navigator.language) ? 'zh' : 'en');
  let scene = location.hash.slice(1); if (!SCENES[scene]) scene = 'fourth-point';
  const press = (b, on) => { b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); };
  const words = () => {
    const k = lang === 'zh' ? 1 : 0; root.lang = k ? 'zh-Hant' : 'en'; document.title = TITLE[k]; frame.title = SCENES[scene][k];
    for (const b of document.querySelectorAll('[data-lang]')) press(b, b.dataset.lang === lang);
  };
  // Only one scene runs at a time: the frame is replaced, so the one before it stops.
  const open = (name) => {
    scene = name; frame.contentWindow.location.replace(new URL(`./${name}.html?v=sq-5`, location.href)); words();
    for (const b of document.querySelectorAll('[data-scene]')) press(b, b.dataset.scene === name);
    for (const p of document.querySelectorAll('[data-about]')) p.hidden = p.dataset.about !== name;
  };
  for (const b of document.querySelectorAll('[data-lang]')) b.addEventListener('click', () => { lang = b.dataset.lang; words(); });
  for (const b of document.querySelectorAll('[data-scene]')) b.addEventListener('click', () => { history.replaceState(null, '', `#${b.dataset.scene}`); open(b.dataset.scene); });
  const full = document.getElementById('full'); if (frame.requestFullscreen) full.addEventListener('click', () => frame.requestFullscreen()); else full.hidden = true;
  open(scene);
}
