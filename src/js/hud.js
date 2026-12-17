let hudEl = null;
let labelEl = null;
let valueEl = null;
let hideTimer = 0;
let removeTimer = 0;

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clearTimers() {
  if (hideTimer) {
    window.clearTimeout(hideTimer);
    hideTimer = 0;
  }
  if (removeTimer) {
    window.clearTimeout(removeTimer);
    removeTimer = 0;
  }
}

function finishHide() {
  if (!hudEl) return;
  hudEl.hidden = true;
  hudEl.classList.remove('is-visible');
}

export function initHud({ hud, hudLabel, hudValue }) {
  hudEl = hud;
  labelEl = hudLabel;
  valueEl = hudValue;
}

export function showHud(label, value = '', duration = 900) {
  if (!hudEl || !labelEl || !valueEl) return;
  clearTimers();

  labelEl.textContent = label;
  valueEl.textContent = value;
  valueEl.hidden = !value;

  hudEl.hidden = false;
  hudEl.classList.remove('is-visible');

  if (prefersReducedMotion()) {
    hudEl.classList.add('is-visible');
  } else {
    window.requestAnimationFrame(() => {
      hudEl.classList.add('is-visible');
    });
  }

  hideTimer = window.setTimeout(() => {
    hideTimer = 0;
    hideHud();
  }, duration);
}

export function hideHud() {
  if (!hudEl || hudEl.hidden) return;
  clearTimers();

  if (prefersReducedMotion()) {
    finishHide();
    return;
  }

  hudEl.classList.remove('is-visible');
  removeTimer = window.setTimeout(() => {
    removeTimer = 0;
    finishHide();
  }, 180);
}
