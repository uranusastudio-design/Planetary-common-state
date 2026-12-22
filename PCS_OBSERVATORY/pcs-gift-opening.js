/*
 * The gift that opens the entry page (Alvin, 2026-12-22).
 *
 * A wrapped box falls to the middle of the screen, opens, and what is inside is
 * one sentence in four languages. It is an overlay of its own: the entry page
 * under it is frozen, so this file only reads it and never writes to it.
 *
 * Nobody sees it before Christmas Day in Taiwan: it opens at 2026-12-25 00:00
 * (UTC+8), one moment for the whole world, because the videos on YouTube open
 * at that moment too. At the same moment the YouTube card turns from the
 * channel, which is what index.html carries, to the Christmas playlist.
 *
 * Both stay for three months, to 2027-03-25 00:00 (UTC+8). After that there is
 * no gift, and the card is the channel again.
 *
 * Every movement is a transform or an opacity handed to the Web Animations API
 * up front, on one shared clock. The page is loading Cesium at the same moment,
 * and a drawing loop on the main thread would stutter through exactly the part
 * people are looking at.
 */
(function initializeGiftOpening(global) {
  "use strict";

  const document = global.document;
  const LANGUAGES = ["zh-TW", "en", "ja", "ko"];
  const OPENS = Date.parse("2026-12-25T00:00:00+08:00");
  const CLOSES = Date.parse("2027-03-25T00:00:00+08:00");
  const PLAYLIST = Object.freeze({
    href: "https://youtube.com/playlist?list=PLXxgm3DIGLN4&si=WqOpKvm61H4ZrZCU",
    title: "Merry X'mas and Happy New Year! 🎁",
    date: "12/25",
    gift: Object.freeze({
      "zh-TW": "給地球的禮物",
      en: "A Gift to Earth",
      ja: "地球への贈り物",
      ko: "지구에게 보내는 선물",
    }),
    label: "Merry X'mas and Happy New Year! 12/25, a gift to Earth: URANUS A STUDIO playlist on YouTube (opens in a new tab)",
  });

  // Alvin's sentence, and under it what PCS is and what was completed, in the
  // terms of the paper that defines the word (publications_gist_mp10).
  const COPY = {
    "zh-TW": {
      headline: "千禧年題目完攻",
      meaning: "PCS 是數學工具、幾何工具，也是物理工具。七題的幾何—物理對應，完成。",
      close: "關閉",
    },
    en: {
      headline: "Millennium Problems: Complete Conquest",
      meaning: "PCS is a mathematical tool, a geometric tool and a physical tool. The geometric–physical alignment of all seven problems: complete.",
      close: "Close",
    },
    ja: {
      headline: "ミレニアム問題 完全攻略",
      meaning: "PCS は数学の道具であり、幾何の道具であり、物理の道具でもある。七問の幾何学的・物理的整合、完成。",
      close: "閉じる",
    },
    ko: {
      headline: "밀레니엄 문제 완전 정복",
      meaning: "PCS는 수학의 도구이자 기하의 도구이며, 물리의 도구이기도 하다. 일곱 문제의 기하학적·물리적 정렬, 완성.",
      close: "닫기",
    },
  };

  // Milliseconds on the shared clock.
  const TIME = { land: 740, settled: 1350, open: 1950, text: 2300, read: 3500, leave: 9200, end: 9900 };
  const CONFETTI = ["#ffd54f", "#e8c35a", "#f5f5f5", "#c62828", "#2e7d32", "#22d3ee"];
  const PROBLEMS = 7;

  /**
   * Opening the site plays it; so does reloading. Coming back to the entry page
   * from a page inside the observatory, or with the back button, does not.
   */
  function shouldPlay({ navigationType, referrer, location }) {
    if (navigationType === "back_forward") return false;
    if (navigationType === "reload" || !referrer) return true;
    try {
      const from = new URL(referrer);
      const base = new URL("./", location);
      const inside = from.origin === base.origin && from.pathname.startsWith(base.pathname);
      return !inside;
    } catch (error) {
      return true;
    }
  }

  const STYLE = `
    .pcs-gift { position: fixed; inset: 0; z-index: 10050; overflow: hidden; cursor: pointer; color: #fff; opacity: 0;
      --s: clamp(104px, 21vmin, 188px); --arc: 3px; --h: calc(var(--s) * 0.8); --l: calc(var(--s) * 1.08); --r: calc(var(--s) * 0.2);
      background: radial-gradient(circle at 50% 56%, #160f06, #000 62%); -webkit-tap-highlight-color: transparent; }
    .pcs-gift * { box-sizing: border-box; }
    .pcs-gift__scene { position: absolute; left: 50%; top: 50%; width: 0; height: 0; perspective: 1100px; }
    .pcs-gift__lift, .pcs-gift__drop, .pcs-gift__squash, .pcs-gift__turn, .pcs-gift__box, .pcs-gift__lid, .pcs-gift__bow { transform-style: preserve-3d; }
    .pcs-gift__lift, .pcs-gift__drop, .pcs-gift__squash, .pcs-gift__turn { position: absolute; left: 0; top: 0; width: 0; height: 0; }
    .pcs-gift__squash { transform-origin: 0 calc(var(--h) / 2); }
    .pcs-gift__box { position: absolute; left: calc(var(--s) / -2); top: calc(var(--h) / -2); width: var(--s); height: var(--h); }
    .pcs-gift__wall { position: absolute; inset: 0; transform-origin: 50% 100%; border-radius: 2px;
      background: linear-gradient(90deg, transparent 41%, #b98a1f 41%, #ffe08a 47%, #e8c35a 55%, #a97a16 59%, transparent 59%), linear-gradient(160deg, #d8383a, #a91d1f 78%); }
    .pcs-gift__wall--1, .pcs-gift__wall--3 { filter: brightness(0.72); }
    .pcs-gift__floor { position: absolute; left: 0; bottom: calc(var(--s) / -2); width: var(--s); height: var(--s); transform: rotateX(90deg);
      background: radial-gradient(circle, #fff6d8, #ffd54f 38%, #8c1517 78%); }
    .pcs-gift__lid { position: absolute; left: calc((var(--s) - var(--l)) / 2); top: calc(var(--s) * -0.06); width: var(--l); height: var(--r); }
    .pcs-gift__rim { position: absolute; inset: 0; background: linear-gradient(90deg, transparent 41%, #b98a1f 41%, #ffe08a 47%, #e8c35a 55%, #a97a16 59%, transparent 59%), linear-gradient(180deg, #ec4a4a, #bd2426); }
    .pcs-gift__rim--1, .pcs-gift__rim--3 { filter: brightness(0.74); }
    .pcs-gift__top { position: absolute; left: 0; top: calc(var(--l) / -2); width: var(--l); height: var(--l); transform: rotateX(90deg);
      background: linear-gradient(90deg, transparent 41%, #e8c35a 41%, #fff0b8 50%, #e8c35a 59%, transparent 59%), linear-gradient(0deg, transparent 41%, #e8c35a 41%, #fff0b8 50%, #e8c35a 59%, transparent 59%), linear-gradient(135deg, #f25a58, #cf2f30); }
    .pcs-gift__bow { position: absolute; left: 50%; bottom: 100%; width: 0; height: 0; }
    .pcs-gift__bow svg { position: absolute; left: calc(var(--s) * -0.46); bottom: calc(var(--s) * -0.03); width: calc(var(--s) * 0.92); height: calc(var(--s) * 0.506); overflow: visible; }
    .pcs-gift__pool { position: absolute; left: 50%; top: calc(50% + var(--h) * 0.62); width: calc(var(--s) * 2.6); height: calc(var(--s) * 0.7); margin-left: calc(var(--s) * -1.3); border-radius: 50%;
      background: radial-gradient(closest-side, rgba(255, 224, 138, 0.26), transparent); }
    .pcs-gift__glow { position: absolute; left: 50%; top: 66%; width: 120vmin; height: 120vmin; margin: -60vmin 0 0 -60vmin; border-radius: 50%;
      background: radial-gradient(closest-side, rgba(255, 246, 216, 0.95), rgba(255, 213, 79, 0.42) 26%, rgba(232, 195, 90, 0.12) 58%, transparent); }
    .pcs-gift__burst { position: absolute; left: 50%; top: 62%; width: 0; height: 0; }
    .pcs-gift__burst i { position: absolute; display: block; width: 8px; height: 14px; border-radius: 1px; }
    .pcs-gift__message { position: absolute; left: 0; right: 0; top: 39%; padding: 0 clamp(18px, 5vw, 64px); text-align: center; transform: translateY(-50%); }
    .pcs-gift__stars { display: flex; justify-content: center; gap: clamp(16px, 4.4vw, 46px); height: 44px; margin-bottom: clamp(6px, 1.6vh, 16px); }
    .pcs-gift__stars span { display: block; }
    .pcs-gift__stars i { display: block; width: clamp(15px, 2.2vmin, 21px); aspect-ratio: 1; background: #ffe08a; clip-path: polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%); }
    .pcs-gift__headline { margin: 0; font-weight: 800; line-height: 1.22; text-wrap: balance; text-shadow: 0 0 34px rgba(255, 213, 79, 0.5), 0 2px 12px rgba(0, 0, 0, 0.85); }
    .pcs-gift__headline--main { font-size: clamp(2rem, 6.6vmin, 4.4rem); letter-spacing: 0.04em; }
    .pcs-gift__headline--main:lang(en) { font-size: clamp(1.7rem, 5.2vmin, 3.5rem); letter-spacing: 0; }
    .pcs-gift__headline, .pcs-gift__meaning:lang(ko) { word-break: keep-all; }
    .pcs-gift__meaning:lang(ja) { word-break: auto-phrase; }
    .pcs-gift__others { display: grid; gap: clamp(3px, 0.8vh, 8px); margin-top: clamp(10px, 2vh, 20px); }
    .pcs-gift__others .pcs-gift__headline { color: #ffe9b0; font-size: clamp(0.98rem, 2.6vmin, 1.5rem); font-weight: 650; text-shadow: 0 2px 10px rgba(0, 0, 0, 0.9); }
    .pcs-gift__meaning { max-width: 46em; margin: clamp(12px, 2.4vh, 22px) auto 0; color: rgba(255, 255, 255, 0.82); font-size: clamp(0.8rem, 1.75vmin, 0.98rem); line-height: 1.6; text-wrap: balance; text-shadow: 0 2px 10px rgba(0, 0, 0, 0.9); }
    .pcs-gift__close { position: absolute; top: clamp(10px, 2.4vh, 24px); right: clamp(10px, 2.4vw, 28px); width: 44px; height: 44px; border: 0; padding: 0; color: rgba(255, 255, 255, 0.72); background: transparent; font: 400 1.5rem/44px system-ui, sans-serif; cursor: pointer; }
    .pcs-gift__close:hover, .pcs-gift__close:focus-visible { color: #fff; }
    .pcs-gift__close:focus-visible { outline: 2px solid #22d3ee; outline-offset: -4px; border-radius: 6px; }
    /* Drawn once, then only moved: redrawing at every new scale stalls while the page is busy. */
    .pcs-gift__wall, .pcs-gift__floor, .pcs-gift__rim, .pcs-gift__top, .pcs-gift__bow svg, .pcs-gift__pool, .pcs-gift__glow, .pcs-gift__burst i, .pcs-gift__stars i, .pcs-gift__headline, .pcs-gift__meaning,
    .pcs-gift__lift, .pcs-gift__drop, .pcs-gift__squash, .pcs-gift__turn, .pcs-gift__lid { will-change: transform; }
    .pcs-gift--still .pcs-gift__scene, .pcs-gift--still .pcs-gift__pool, .pcs-gift--still .pcs-gift__glow, .pcs-gift--still .pcs-gift__burst { display: none; }
    @media (max-width: 480px) and (max-height: 700px) {
      .pcs-gift { --s: 84px; --arc: 2px; }
      .pcs-gift__stars { height: 32px; }
      .pcs-gift__message { top: 35%; }
    }
    @media (max-height: 520px) {
      .pcs-gift { --s: 64px; --arc: 1px; }
      .pcs-gift__stars { height: 24px; margin-bottom: 4px; }
      .pcs-gift__message { top: 36%; }
      .pcs-gift__headline--main, .pcs-gift__headline--main:lang(en) { font-size: 1.55rem; }
      .pcs-gift__others { gap: 0; margin-top: 4px; }
      .pcs-gift__others .pcs-gift__headline { font-size: 0.86rem; }
      .pcs-gift__meaning { margin-top: 6px; font-size: 0.74rem; line-height: 1.4; }
    }
  `;

  const BOW = `<svg viewBox="0 0 200 110" aria-hidden="true"><defs><linearGradient id="pcs-gift-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#ecc75c"/><stop offset="1" stop-color="#b3831c"/></linearGradient></defs><g fill="url(#pcs-gift-gold)"><path d="M100 100C84 58 52 40 28 46 2 53 4 92 30 100 52 107 80 106 100 100Z"/><path d="M100 100C116 58 148 40 172 46 198 53 196 92 170 100 148 107 120 106 100 100Z"/></g><g fill="#9c7218"><path d="M84 95C70 72 48 60 34 64 20 68 20 86 36 92 50 97 68 98 84 95Z"/><path d="M116 95C130 72 152 60 166 64 180 68 180 86 164 92 150 97 132 98 116 95Z"/></g><rect x="84" y="84" width="32" height="25" rx="10" fill="#ffe9a6"/><path d="M92 88v17M108 88v17" stroke="#c99a2e" stroke-width="2.5" stroke-linecap="round"/></svg>`;

  function element(tag, className, parent, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    if (parent) parent.append(node);
    return node;
  }

  function play(intro) {
    const still = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const chosen = global.PCSI18n?.getLanguage?.();
    const main = COPY[chosen] ? chosen : "en";
    const animations = [];
    let closing = false;
    let removed = false;

    const style = element("style", "", document.head, STYLE);
    const root = element("div", `pcs-gift${still ? " pcs-gift--still" : ""}`);
    root.dataset.pcsGift = "";

    const pool = element("div", "pcs-gift__pool", root);
    const glow = element("div", "pcs-gift__glow", root);
    const scene = element("div", "pcs-gift__scene", root);
    [pool, glow, scene].forEach((node) => node.setAttribute("aria-hidden", "true"));
    const lift = element("div", "pcs-gift__lift", scene);
    const drop = element("div", "pcs-gift__drop", lift);
    const squash = element("div", "pcs-gift__squash", drop);
    const turn = element("div", "pcs-gift__turn", squash);
    const box = element("div", "pcs-gift__box", turn);
    element("div", "pcs-gift__floor", box);
    const walls = [0, 1, 2, 3].map((side) => element("div", `pcs-gift__wall pcs-gift__wall--${side}`, box));
    const lid = element("div", "pcs-gift__lid", box);
    [0, 1, 2, 3].forEach((side) => {
      element("div", `pcs-gift__rim pcs-gift__rim--${side}`, lid).style.transform = `rotateY(${side * 90}deg) translateZ(calc(var(--l) / 2))`;
    });
    element("div", "pcs-gift__top", lid);
    const bow = element("div", "pcs-gift__bow", lid);
    bow.innerHTML = BOW + BOW;
    bow.lastElementChild.style.transform = "rotateY(90deg)";

    const burst = element("div", "pcs-gift__burst", root);
    burst.setAttribute("aria-hidden", "true");

    const message = element("div", "pcs-gift__message", root);
    message.setAttribute("role", "status");
    const stars = element("div", "pcs-gift__stars", message);
    stars.setAttribute("aria-hidden", "true");
    const headline = element("p", "pcs-gift__headline pcs-gift__headline--main", message, COPY[main].headline);
    headline.lang = main;
    const others = element("div", "pcs-gift__others", message);
    const lines = LANGUAGES.filter((language) => language !== main).map((language) => {
      const line = element("p", "pcs-gift__headline", others, COPY[language].headline);
      line.lang = language;
      return line;
    });
    const meaning = element("p", "pcs-gift__meaning", message, COPY[main].meaning);
    meaning.lang = main;

    const closeButton = element("button", "pcs-gift__close", root, "×");
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", COPY[main].close);

    document.body.append(root);

    const animate = (node, frames, from, to, easing = "linear") => {
      const animation = node.animate(frames, { delay: from, duration: to - from, easing, fill: "both" });
      animations.push(animation);
      return animation;
    };

    const life = animate(root, [
      { opacity: 0, offset: 0 },
      { opacity: 1, offset: 260 / TIME.end },
      { opacity: 1, offset: TIME.leave / TIME.end },
      { opacity: 0, offset: 1 },
    ], 0, TIME.end);

    if (!still) {
      // Falls, lands, bounces twice.
      animate(drop, [
        { transform: "translateY(-95vh)", offset: 0, easing: "cubic-bezier(.5,0,.9,.5)" },
        { transform: "translateY(0)", offset: 0.55, easing: "cubic-bezier(.15,.5,.5,1)" },
        { transform: "translateY(calc(var(--s) * -0.34))", offset: 0.71, easing: "cubic-bezier(.5,0,.85,.5)" },
        { transform: "translateY(0)", offset: 0.86, easing: "ease-out" },
        { transform: "translateY(calc(var(--s) * -0.07))", offset: 0.93, easing: "ease-in" },
        { transform: "translateY(0)", offset: 1 },
      ], 0, TIME.settled);
      animate(squash, [
        { transform: "scale(0.96, 1.05)", offset: 0 },
        { transform: "scale(0.96, 1.05)", offset: 0.52 },
        { transform: "scale(1.13, 0.8)", offset: 0.6 },
        { transform: "scale(0.97, 1.04)", offset: 0.71 },
        { transform: "scale(1.05, 0.93)", offset: 0.88 },
        { transform: "scale(1, 1)", offset: 1 },
      ], 0, TIME.settled, "ease-out");
      animate(turn, [
        { transform: "rotateX(-24deg) rotateY(-246deg) rotateZ(-9deg)", offset: 0, easing: "ease-out" },
        { transform: "rotateX(-24deg) rotateY(-38deg) rotateZ(0deg)", offset: TIME.land / TIME.open },
        { transform: "rotateX(-24deg) rotateY(-38deg) rotateZ(0deg)", offset: TIME.settled / TIME.open },
        { transform: "rotateX(-24deg) rotateY(-41deg) rotateZ(-4deg)", offset: 0.76 },
        { transform: "rotateX(-24deg) rotateY(-35deg) rotateZ(4deg)", offset: 0.83 },
        { transform: "rotateX(-24deg) rotateY(-42deg) rotateZ(-6deg)", offset: 0.9 },
        { transform: "rotateX(-24deg) rotateY(-34deg) rotateZ(5deg)", offset: 0.96 },
        { transform: "rotateX(-24deg) rotateY(-38deg) rotateZ(0deg)", offset: 1 },
      ], 0, TIME.open);
      animate(pool, [
        { opacity: 0, transform: "scale(0.3)", offset: 0 },
        { opacity: 1, transform: "scale(1)", offset: TIME.land / TIME.open },
        { opacity: 1, transform: "scale(1)", offset: 0.94 },
        { opacity: 0, transform: "scale(1.5)", offset: 1 },
      ], 0, TIME.open);

      // Opens: the lid flies, four walls fall outward, the box sinks under the text.
      animate(lift, [{ transform: "translateY(0)" }, { transform: "translateY(17vh)" }], TIME.open, TIME.open + 760, "cubic-bezier(.3,.7,.2,1)");
      animate(lid, [
        { transform: "translate3d(0, 0, 0) rotateX(0deg) rotateZ(0deg)", easing: "cubic-bezier(.12,.6,.5,1)" },
        { transform: "translate3d(calc(var(--s) * 1.5), -62vh, 0) rotateX(210deg) rotateZ(120deg)", offset: 0.45, easing: "cubic-bezier(.5,0,.9,.6)" },
        { transform: "translate3d(calc(var(--s) * 3.4), 110vh, 0) rotateX(520deg) rotateZ(300deg)" },
      ], TIME.open, TIME.open + 1900);
      walls.forEach((wall, side) => {
        const place = `rotateY(${side * 90}deg) translateZ(calc(var(--s) / 2))`;
        animate(wall, [
          { transform: `${place} rotateX(0deg)`, offset: 0 },
          { transform: `${place} rotateX(-97deg)`, offset: 0.62 },
          { transform: `${place} rotateX(-84deg)`, offset: 0.8 },
          { transform: `${place} rotateX(-90deg)`, offset: 1 },
        ], TIME.open + 40, TIME.open + 860, "ease-out");
      });
      animate(glow, [
        { opacity: 0, transform: "scale(0.05)", offset: 0 },
        { opacity: 1, transform: "scale(1.15)", offset: 0.09 },
        { opacity: 0.42, transform: "scale(0.86)", offset: 0.28 },
        { opacity: 0.34, transform: "scale(0.92)", offset: 1 },
      ], TIME.open, TIME.leave, "ease-out");

      for (let index = 0; index < 72; index += 1) {
        const piece = element("i", "", burst);
        const angle = (-90 + (Math.random() - 0.5) * 168) * Math.PI / 180;
        const reach = 0.35 + Math.random() * 0.65;
        const x = Math.cos(angle) * reach * 62;
        const y = Math.sin(angle) * reach * 58;
        const spin = (Math.random() - 0.5) * 1500;
        piece.style.background = CONFETTI[index % CONFETTI.length];
        animate(piece, [
          { opacity: 1, transform: "translate(0, 0) rotate(0deg) scale(0.4)", offset: 0, easing: "cubic-bezier(.08,.7,.4,1)" },
          { opacity: 1, transform: `translate(${x * 0.8}vmin, ${y}vmin) rotate(${spin * 0.5}deg) scale(1)`, offset: 0.34, easing: "cubic-bezier(.45,0,.85,.6)" },
          { opacity: 1, transform: `translate(${x}vmin, ${y + 50}vmin) rotate(${spin * 0.85}deg) scale(1)`, offset: 0.8 },
          { opacity: 0, transform: `translate(${x * 1.05}vmin, ${y + 82}vmin) rotate(${spin}deg) scale(0.9)`, offset: 1 },
        ], TIME.open + Math.random() * 120, TIME.open + 2500 + Math.random() * 1100);
      }
      animate(burst, [{ opacity: 0 }, { opacity: 1 }], TIME.open, TIME.open + 1);
    }

    // Seven lights, one for each problem, settling in an arc over the sentence.
    for (let index = 0; index < PROBLEMS; index += 1) {
      const away = index - (PROBLEMS - 1) / 2;
      const slot = element("span", "", stars);
      slot.style.transform = `translateY(calc(var(--arc) * ${away * away}))`;
      const star = element("i", "", slot);
      if (still) continue;
      const start = TIME.open + 120 + index * 70;
      animate(star, [
        { opacity: 0, transform: `translate(${away * -34}px, 44vh) rotate(-180deg) scale(0.2)`, offset: 0 },
        { opacity: 1, transform: `translate(${away * 10}px, -14px) rotate(20deg) scale(1.5)`, offset: 0.78 },
        { opacity: 1, transform: "translate(0, 0) rotate(0deg) scale(1)", offset: 1 },
      ], start, start + 1050, "cubic-bezier(.2,.7,.3,1)");
    }

    if (!still) {
      animate(headline, [
        { opacity: 0, transform: "translateY(30vh) scale(0.18)", offset: 0 },
        { opacity: 1, transform: "translateY(-6px) scale(1.06)", offset: 0.74 },
        { opacity: 1, transform: "translateY(0) scale(1)", offset: 1 },
      ], TIME.text, TIME.text + 900, "cubic-bezier(.2,.75,.3,1)");
      [...lines, meaning].forEach((line, index) => {
        const start = TIME.text + 560 + index * 150;
        animate(line, [
          { opacity: 0, transform: "translateY(18px)" },
          { opacity: 1, transform: "translateY(0)" },
        ], start, start + 520, "ease-out");
      });
    }

    const watcher = new MutationObserver(() => {
      if (!intro.isConnected || intro.classList.contains("is-exiting")) close();
    });

    function remove() {
      if (removed) return;
      removed = true;
      watcher.disconnect();
      document.removeEventListener("keydown", onKey, true);
      animations.forEach((animation) => animation.cancel());
      root.remove();
      style.remove();
    }

    function close() {
      if (closing) return;
      closing = true;
      root.style.pointerEvents = "none";
      const opacity = global.getComputedStyle(root).opacity;
      const leaving = root.animate([{ opacity }, { opacity: 0 }], { duration: 320, fill: "forwards" });
      leaving.onfinish = remove;
      // A page too busy to draw must still let go of the screen.
      global.setTimeout(remove, 600);
    }

    // The first press brings the sentence; the next one closes the gift.
    function advance() {
      if (still || Number(life.currentTime) >= TIME.read) {
        close();
        return;
      }
      animations.forEach((animation) => { animation.currentTime = TIME.read; });
    }

    function onKey(event) {
      if (["Shift", "Control", "Alt", "Meta"].includes(event.key)) return;
      if (event.key === "Escape" || event.key === "Tab" || event.target === closeButton) close();
      else advance();
    }

    life.onfinish = () => { if (!closing) remove(); };
    root.addEventListener("click", (event) => (event.target === closeButton ? close() : advance()));
    document.addEventListener("keydown", onKey, true);
    watcher.observe(intro, { attributes: true, attributeFilter: ["class"] });
    watcher.observe(intro.parentNode, { childList: true });
  }

  // Returns what puts the channel card back, exactly as index.html wrote it.
  function turnChannelCard() {
    const card = document.querySelector(".pcs-release-channel");
    const play = card?.querySelector(".pcs-release-video__play");
    const [title, line] = card?.querySelectorAll(".pcs-release-channel__label > *") ?? [];
    if (!title || !line || !play) return null;
    const channel = card.cloneNode(true);
    card.href = PLAYLIST.href;
    card.setAttribute("aria-label", PLAYLIST.label);
    title.textContent = PLAYLIST.title;
    // One line more than the channel card has: on a small phone the title stays
    // on one line and the play button moves up out of its way.
    title.style.fontSize = "min(0.92rem, 4vw)";
    play.style.top = "40%";
    line.textContent = `${PLAYLIST.date} `;
    line.style.color = "#ffe9b0";
    LANGUAGES.forEach((language, index) => {
      if (index) line.append(index === 2 ? document.createElement("br") : " · ");
      const phrase = element("span", "", line, PLAYLIST.gift[language]);
      phrase.lang = language;
      phrase.style.whiteSpace = "nowrap";
    });
    return () => card.replaceWith(channel);
  }

  function openGift() {
    const intro = document.querySelector("#pcs-intro");
    if (!intro || intro.classList.contains("is-exiting") || !global.Element.prototype.animate) return;
    const navigation = global.performance?.getEntriesByType?.("navigation")?.[0];
    if (!shouldPlay({ navigationType: navigation?.type, referrer: document.referrer, location: global.location.href })) return;

    // Opened in a background tab: wait until someone is looking.
    if (document.visibilityState === "hidden") {
      const onVisible = () => {
        if (document.visibilityState === "hidden") return;
        document.removeEventListener("visibilitychange", onVisible);
        if (intro.isConnected && !intro.classList.contains("is-exiting")) play(intro);
      };
      document.addEventListener("visibilitychange", onVisible);
      return;
    }
    // Two frames, so the page is on screen before the box starts to fall.
    global.requestAnimationFrame(() => global.requestAnimationFrame(() => {
      if (intro.isConnected && !intro.classList.contains("is-exiting")) play(intro);
    }));
  }

  // Runs `action` at `moment`, for whoever still has this page open by then.
  // Never more than a minute at a time, so a computer that slept catches up.
  function at(moment, action) {
    const early = moment - Date.now();
    if (early > 0) global.setTimeout(() => at(moment, action), Math.min(early, 60000));
    else action();
  }

  function start() {
    if (Date.now() >= CLOSES) return;
    at(OPENS, () => {
      const turnBack = turnChannelCard();
      if (turnBack) at(CLOSES, turnBack);
      openGift();
    });
  }

  global.PCSGiftOpening = Object.freeze({ COPY, TIME, OPENS, CLOSES, PLAYLIST, shouldPlay });
  start();
})(window);
