import fs from "node:fs";
import path from "node:path";

const port = process.env.CDP_PORT || "18831";
const base = process.env.BASE_URL || "http://127.0.0.1:8767/PCS_OBSERVATORY/";
const output = process.env.OUTPUT_DIR || path.resolve("test-results/human-machine-collaboration");
fs.mkdirSync(output, { recursive: true });

const created = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent("about:blank")}`, { method: "PUT" }).then((response) => response.json());
const socket = new WebSocket(created.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let sequence = 0;
const pending = new Map();
const exceptions = [];
const networkFailures = [];
const requests = new Map();

socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const task = pending.get(message.id);
    pending.delete(message.id);
    return message.error ? task.reject(new Error(message.error.message)) : task.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  if (message.method === "Network.requestWillBeSent") requests.set(message.params.requestId, message.params.request.url);
  if (message.method === "Network.loadingFailed" && !message.params.canceled) networkFailures.push({ url: requests.get(message.params.requestId), error: message.params.errorText });
});

const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const assert = (value, message) => { if (!value) throw new Error(message); };
const navigate = async (url) => {
  await send("Page.navigate", { url });
  await wait(600);
};
const viewport = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, screenWidth: width, screenHeight: height, deviceScaleFactor: 1, mobile: width < 700 });
const screenshot = async (name) => {
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
  fs.writeFileSync(path.join(output, name), Buffer.from(result.data, "base64"));
  return name;
};

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");

try {
  const responsive = {};
  for (const [width, height] of [[1920, 1080], [1440, 900], [390, 844]]) {
    await viewport(width, height);
    await navigate(`${base}human-machine-collaboration/?qa=${width}`);
    await evaluate(`(() => {
      const selector = document.querySelector('#manifesto-language');
      selector.value = 'zh-TW';
      selector.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    responsive[`${width}x${height}`] = await evaluate(`(() => ({
      title: document.querySelector('h1')?.textContent,
      subtitle: document.querySelector('.subtitle')?.textContent,
      paragraphs: document.querySelectorAll('[data-manifesto] p').length,
      chain: document.querySelectorAll('.responsibility-chain li').length,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      bodyFont: parseFloat(getComputedStyle(document.body).fontSize),
      backVisible: Boolean(document.querySelector('.back-link')?.getClientRects().length),
      cesium: Boolean(window.Cesium) || document.querySelectorAll('.cesium-viewer, canvas').length
    }))()`);
    await screenshot(`manifesto-${width}x${height}.png`);
  }

  const languages = await evaluate(`(async () => {
    const selector = document.querySelector('#manifesto-language');
    const out = {};
    for (const language of ['en', 'zh-TW', 'ja', 'ko']) {
      selector.value = language;
      selector.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 30));
      out[language] = { title: document.querySelector('h1').textContent, lang: document.documentElement.lang };
    }
    return out;
  })()`);

  await viewport(1440, 900);
  await navigate(`${base}?manifesto-home-qa=1`);
  const homepage = await evaluate(`(() => {
    document.querySelectorAll('[data-observatory-content]').forEach(element => { element.removeAttribute('inert'); element.removeAttribute('aria-hidden'); });
    document.body.classList.remove('intro-active');
    document.querySelector('#pcs-intro')?.remove();
    document.querySelectorAll('[data-release-banner-ready]').forEach(element => { element.hidden = false; });
    document.querySelector('#pcs-update-banner').hidden = false;
    const principle = document.querySelector('.human-machine-principle');
    const info = document.querySelector('.pcs-release-banner__info');
    const video = document.querySelector('.pcs-release-video');
    const actions = document.querySelector('.pcs-release-banner__actions');
    return {
      principleVisible: Boolean(principle?.getClientRects().length),
      principleInsideInfo: principle?.parentElement === info,
      principleAfterActions: Boolean(actions && principle && (actions.compareDocumentPosition(principle) & Node.DOCUMENT_POSITION_FOLLOWING)),
      videoVisible: Boolean(video?.getClientRects().length),
      cta: principle?.querySelector('a')?.getAttribute('href'),
      nav: document.querySelector('.principle-nav-link')?.getAttribute('href'),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
    };
  })()`);
  await screenshot("homepage-principle-1440x900.png");

  const clickRoute = async (selector) => {
    await evaluate(`document.querySelector(${JSON.stringify(selector)})?.click()`);
    await wait(500);
    return evaluate(`({ path: location.pathname, marker: Boolean(document.querySelector('[data-manifesto]')) })`);
  };
  const ctaNavigation = await clickRoute(".human-machine-principle a");
  const backNavigation = await clickRoute(".back-link");
  await navigate(`${base}?manifesto-nav-qa=1`);
  const navNavigation = await clickRoute(".principle-nav-link");
  await send("Page.reload", { ignoreCache: true });
  await wait(500);
  const directReload = await evaluate(`({ path: location.pathname, marker: Boolean(document.querySelector('[data-manifesto]')), title: document.querySelector('h1')?.textContent })`);

  await navigate(`${base}definitely-not-a-real-manifesto-route`);
  const missing = await evaluate(`({ title: document.querySelector('h1')?.textContent || '', marker: Boolean(document.querySelector('[data-manifesto]')) })`);

  for (const [size, result] of Object.entries(responsive)) {
    assert(/PCS 人機合作宣言/.test(result.title), `${size} title`);
    assert(result.paragraphs === 13 && result.chain === 6, `${size} content completeness`);
    assert(!result.overflow && result.bodyFont >= 16 && result.backVisible, `${size} responsive/accessibility`);
    assert(!result.cesium, `${size} lightweight route`);
  }
  assert(languages.en.title === "PCS Human–Machine Collaboration Manifesto", "English title");
  assert(languages["zh-TW"].title === "PCS 人機合作宣言", "Traditional Chinese title");
  assert(languages.ja.title === languages.en.title && languages.ko.title === languages.en.title, "ja/ko English fallback");
  assert(homepage.principleVisible && homepage.principleInsideInfo && homepage.principleAfterActions && homepage.videoVisible, "homepage architecture");
  assert(homepage.cta === "./human-machine-collaboration/" && homepage.nav === "./human-machine-collaboration/", "homepage routes");
  assert(!homepage.overflow, "homepage overflow");
  assert(ctaNavigation.marker && /human-machine-collaboration\/$/.test(ctaNavigation.path), "homepage CTA navigation");
  assert(!backNavigation.marker && /PCS_OBSERVATORY\/$/.test(backNavigation.path), "manifesto back navigation");
  assert(navNavigation.marker && /human-machine-collaboration\/$/.test(navNavigation.path), "official navigation entry");
  assert(directReload.marker && /PCS (人機合作宣言|Human–Machine Collaboration Manifesto)/.test(directReload.title), "direct route reload");
  assert(!missing.marker && !/Human–Machine Collaboration Manifesto|人機合作宣言/.test(missing.title), "404 must not masquerade as manifesto route");

  const report = {
    generatedAt: new Date().toISOString(),
    base,
    responsive,
    languages,
    homepage,
    navigation: { ctaNavigation, backNavigation, navNavigation, directReload },
    missing,
    exceptions,
    networkFailures: networkFailures.filter((item) => item.url?.startsWith(new URL(base).origin) && !/favicon/i.test(item.url))
  };
  assert(!report.exceptions.length, "console/runtime exceptions");
  fs.writeFileSync(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report, null, 2));
} finally {
  socket.close();
  await fetch(`http://127.0.0.1:${port}/json/close/${created.id}`).catch(() => {});
}
