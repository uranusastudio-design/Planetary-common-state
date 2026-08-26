(function exposeHistoryReplayRuntime(global) {
  function timestamp(frame) { return typeof frame === "string" ? frame : frame?.timestamp; }
  function previous(index) { return Math.max(0, Number(index) - 1); }
  function next({ frames, index, gapThresholdSeconds, gapPolicy }) {
    if (!Array.isArray(frames) || index >= frames.length - 1) return { index, state: "END_OF_ARCHIVE" };
    const current = Date.parse(timestamp(frames[index]));
    const following = Date.parse(timestamp(frames[index + 1]));
    const missing = Number.isFinite(current) && Number.isFinite(following)
      && following - current > Number(gapThresholdSeconds) * 1000;
    if (missing && gapPolicy === "stop") return { index, state: "STOPPED_AT_MISSING_FRAME" };
    return { index: index + 1, state: missing ? "MISSING_FRAME_SKIPPED" : "FRAME_ADVANCED" };
  }
  function delayMs(speed) { return 1000 / Math.max(0.5, Number(speed) || 1); }
  global.PCSHistoryReplayRuntime = Object.freeze({ timestamp, previous, next, delayMs });
})(typeof window === "undefined" ? globalThis : window);
