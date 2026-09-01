import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.PCS_CDP_PORT || 9227);
const url = process.env.PCS_TEST_URL || "http://127.0.0.1:9000/PCS_OBSERVATORY/";
const output = process.env.PCS_ROUTING_OUTPUT || "/Users/alvin/.openclaw/workspace/artifacts/deep-space-routing-repair-2026-09-01";
fs.mkdirSync(output, { recursive: true });

const target = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent("about:blank")}`, { method: "PUT" }).then(response => response.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
const pending = new Map();
const consoleErrors = [];
const failedRequests = [];
const planckResponses = [];
let sequence = 0;

await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

socket.addEventListener("message", event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const item = pending.get(message.id);
    pending.delete(message.id);
    return message.error ? item.reject(new Error(message.error.message)) : item.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") consoleErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  if (message.method === "Network.loadingFailed" && !message.params.canceled) failedRequests.push(message.params.errorText);
  if (message.method === "Network.responseReceived" && message.params.response.url.includes("/planck/")) planckResponses.push({ url: message.params.response.url, status: message.params.response.status });
});

const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async expression => {
  const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
};
const waitFor = async (expression, timeout = 60000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await evaluate(`Boolean(${expression})`)) return;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error(`Timeout: ${expression}`);
};
const capture = async name => {
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  fs.writeFileSync(path.join(output, name), Buffer.from(shot.data, "base64"));
};

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url });
try {
  await waitFor("window.PCSDeepSpaceManager?.debug?.().initialized === true");
} catch (error) {
  const dependencies = await evaluate(`(() => ({
    readyState: document.readyState,
    manager: Boolean(window.PCSDeepSpaceManager),
    routing: Boolean(window.PCSDeepSpaceRouting),
    compact: Boolean(window.PCSCompactTransient),
    compactLayer: Boolean(window.PCSCompactTransientLayer),
    phase3: Boolean(window.PCSPhase3Coordinates),
    phase4: Boolean(window.PCSPhase4Coordinates),
  }))()`);
  throw new Error(`${error.message} ${JSON.stringify({ dependencies, consoleErrors, failedRequests })}`);
}
await evaluate("window.PCSDeepSpaceManager.open(); window.PCSDeepSpaceManager.enterObservableUniverse(); true");
await waitFor("window.PCSDeepSpaceManager.debug().scaleContext === 'observable-universe'");
await waitFor("window.PCSDeepSpaceRoutingRuntimeDebug?.()?.renderedRecords > 0");

await evaluate(`(() => {
  document.querySelectorAll('[data-ds-object-filter]').forEach(input => {
    input.dataset.userSet = 'true'; input.checked = input.value === 'FRB';
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  return true;
})()`);
await waitFor("window.PCSDeepSpaceRoutingRuntimeDebug?.()?.sourceRecords === 600");
const routing = await evaluate("window.PCSDeepSpaceRoutingRuntimeDebug()");
await capture("routing-desktop-1440x900.png");

await evaluate(`(() => {
  const details = document.querySelector('[data-planck-panel] details');
  const family = document.querySelector('[data-planck-family]');
  const frequency = document.querySelector('[data-planck-frequency]');
  const nside = document.querySelector('[data-planck-nside]');
  const toggle = document.querySelector('[data-planck-enable]');
  details.open = true;
  family.value = 'frequency';
  family.dispatchEvent(new Event('change', { bubbles: true }));
  frequency.value = 'frequency-545-pr3-i_stokes';
  nside.value = '64';
  toggle.checked = true;
  toggle.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
})()`);
await waitFor("window.PCSPlanckObservation?.debugActive?.()?.loaded === true && window.PCSPlanckObservation.debugActive().renderer === 'SAMPLED_HEALPIX_POINT_SKY'");
{
  const started = Date.now();
  while (planckResponses.filter(item => item.status === 200).length < 13 && Date.now() - started < 30000) {
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  await new Promise(resolve => setTimeout(resolve, 1200));
}
const planck = await evaluate("window.PCSPlanckObservation.debugActive()");
const status = await evaluate("document.querySelector('[data-ds-routing-status]').textContent");
await capture("planck-desktop-1440x900.png");

await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: 390, screenHeight: 844 });
await new Promise(resolve => setTimeout(resolve, 800));
const mobile = await evaluate(`(() => ({
  overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  routingVisible: document.querySelector('[data-ds-routing-status]').getBoundingClientRect().width > 0,
  planckVisible: document.querySelector('[data-planck-panel]').getBoundingClientRect().width > 0,
}))()`);
await capture("mobile-390x844.png");

const report = {
  url, routing, planck, status, mobile, consoleErrors, failedRequests, planckResponses,
  acceptance: {
    frbCheckboxRenders600: routing.sourceRecords === 600 && routing.positionedRecords === 600 && routing.renderedRecords === 600,
    angularOnly: routing.placement === "OBSERVER_CENTERED_ANGULAR_SKY" && routing.exactDistanceImplied === false,
    planckLoaded: planck.loaded === true && planck.renderer === "SAMPLED_HEALPIX_POINT_SKY" && planck.layerId === "frequency-545-pr3-i_stokes" && planck.nside === 64 && planck.points > 49000,
    planckAssetsVersioned: planckResponses.some(item => item.url.includes("v=planck-frequency-pr3-24ed90c")),
    planckNetworkSuccess: planckResponses.length >= 13 && planckResponses.every(item => item.status === 200),
    consoleErrorsZero: consoleErrors.length === 0,
    requiredNetworkFailuresZero: failedRequests.length === 0,
    mobileNoOverflow: mobile.overflow === false,
    mobileControlsVisible: mobile.routingVisible && mobile.planckVisible,
  },
};
fs.writeFileSync(path.join(output, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
socket.close();
if (Object.values(report.acceptance).some(value => !value)) {
  console.error(JSON.stringify(report, null, 2));
  process.exitCode = 1;
} else console.log(JSON.stringify(report, null, 2));
