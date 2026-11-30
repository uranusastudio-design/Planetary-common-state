// The mathematics laboratory is loaded only when explicitly selected.
const buttons = [...document.querySelectorAll('[data-workspace-mode]')];
const four = document.querySelector('#four-d-workspace');
const five = document.querySelector('#five-d-workspace');
const status = document.querySelector('#workspace-mode-status');
let laboratory = null, loading = null, generation = 0, mode = '4d';

async function setMode(next) {
  if (!['4d', '5d'].includes(next)) return false;
  const request = ++generation;
  if (next === '4d') {
    laboratory?.deactivate();
    four.hidden = false; five.hidden = true; mode = next;
    status.textContent = '4D SPACETIME · 原始天文樣本與圖層保留 / Astronomical sources preserved';
  } else {
    window.PCS4DDebug?.stop();
    status.textContent = '正在開啟幾何演化實驗室 / Opening geometry laboratory…';
    try {
      loading ||= import('./lab.mjs');
      const module = await loading;
      if (request !== generation) return false;
      laboratory ||= module.createLaboratory(five);
      four.hidden = true; five.hidden = false; mode = next;
      laboratory.activate();
      status.textContent = 'PURE_MATHEMATICS · PCS 自定義研究架構，非物理第五維 / Not a fifth physical spacetime dimension';
    } catch (error) {
      loading = null;
      four.hidden = false; five.hidden = true; mode = '4d';
      status.textContent = '實驗室未載入 / Laboratory unavailable: ' + error.message;
      return false;
    }
  }
  for (const button of buttons) {
    const selected = button.dataset.workspaceMode === mode;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
  return true;
}

buttons.forEach(button => button.addEventListener('click', () => setMode(button.dataset.workspaceMode)));
window.addEventListener('pagehide', () => laboratory?.deactivate());
window.PCSWorkspaceModes = Object.freeze({ setMode, snapshot: () => ({ mode, laboratoryLoaded: Boolean(laboratory) }) });
