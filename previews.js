const previewPlayback = document.querySelector('[data-preview-playback]');
const previewPlaybackLabel = previewPlayback.querySelector('[data-playback-label]');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const previewDuration = 2600;
const hasIntersectionObserver = typeof IntersectionObserver === 'function';
const previews = [...document.querySelectorAll('[data-project-preview]')].map((card) => {
  const controls = card.querySelector('.preview-steps');
  return {
    card,
    controls,
    stages: [...card.querySelectorAll('[data-preview-stage]')],
    buttons: [...controls.querySelectorAll('button')],
    index: 0,
    inView: !hasIntersectionObserver,
    manual: false,
    timer: null
  };
});

let playing = false;

function showPreviewStep(preview, index, animate = true) {
  preview.index = index;
  for (const [position, stage] of preview.stages.entries()) {
    const active = position === index;
    stage.hidden = !active;
    stage.classList.toggle('is-entering', active && animate);
    preview.buttons[position].setAttribute('aria-pressed', String(active));
  }
}

function canAdvancePreview(preview) {
  return !preview.manual && preview.index < preview.stages.length - 1;
}

function syncPreviewPlayback() {
  const complete = previews.every((preview) => !canAdvancePreview(preview));
  if (complete) playing = false;

  for (const preview of previews) {
    const shouldAdvance = playing && !document.hidden && preview.inView && canAdvancePreview(preview);
    if (!shouldAdvance && preview.timer !== null) {
      window.clearTimeout(preview.timer);
      preview.timer = null;
    } else if (shouldAdvance && preview.timer === null) {
      preview.timer = window.setTimeout(() => {
        preview.timer = null;
        showPreviewStep(preview, preview.index + 1);
        syncPreviewPlayback();
      }, previewDuration);
    }
  }

  if (playing) {
    previewPlaybackLabel.textContent = 'Pause previews';
  } else if (complete) {
    previewPlaybackLabel.textContent = 'Replay previews';
  } else {
    previewPlaybackLabel.textContent = previews.some((preview) => preview.index > 0)
      ? 'Resume previews'
      : 'Play previews';
  }
  previewPlayback.toggleAttribute('data-playing', playing);
}

for (const preview of previews) {
  preview.controls.hidden = false;
  for (const [index, button] of preview.buttons.entries()) {
    button.addEventListener('click', () => {
      preview.manual = true;
      showPreviewStep(preview, index);
      syncPreviewPlayback();
    });
  }
}

previewPlayback.hidden = false;
previewPlayback.addEventListener('click', () => {
  if (playing) {
    playing = false;
  } else {
    const replay = previews.every((preview) => !canAdvancePreview(preview));
    for (const preview of previews) {
      preview.manual = false;
      if (replay) showPreviewStep(preview, 0, false);
    }
    playing = true;
  }
  syncPreviewPlayback();
});

if (hasIntersectionObserver) {
  const observation = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const preview = previews.find((item) => item.card === entry.target);
      preview.inView = entry.isIntersecting && entry.intersectionRatio >= .3;
    }
    syncPreviewPlayback();
  }, { threshold: .3 });
  for (const preview of previews) observation.observe(preview.card);
}

document.addEventListener('visibilitychange', syncPreviewPlayback);
motionPreference.addEventListener('change', (event) => {
  if (event.matches) {
    playing = false;
    syncPreviewPlayback();
  }
});
syncPreviewPlayback();
