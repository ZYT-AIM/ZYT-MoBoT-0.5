// Illustrative times, in percent of the timeline. Each line is a sampling slot.
// A queued rollout can reuse a slot before the original group is complete.
(() => {
  const figure = document.querySelector('#sandbox-rollouts');
  const chart = figure.querySelector('.sandbox-chart');
  const groups = [...figure.querySelectorAll('.sandbox-group')];
  const counts = figure.querySelectorAll('.sandbox-count');
  const phases = figure.querySelectorAll('[data-phase]');
  const notes = figure.querySelectorAll('figcaption span');
  const toggle = figure.querySelector('.sandbox-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const updateStart = 45;
  const syncEnd = 72;

  // The pause has a minimum display width. Keep bars and cursor on the same scale.
  function offset(time) {
    const paused = Math.max(0, Math.min(time, syncEnd) - updateStart);
    return `calc(${time - paused} * var(--sample-unit) + ${paused / (syncEnd - updateStart)} * var(--pause))`;
  }

  const sceneChange = 2; // Illustrative duration, in percentage points.
  const finishes = [
    [23, 31, 27, 40, 36, 42, 29, 39],
    [35, 79, 39, 88, 75, 80, 42, 77],
    [40, 85, 82, 96, 78, 89, 76, 92],
  ];

  finishes.forEach((ends, row) => {
    ends.forEach((end, index) => {
      const original = document.createElement('span');
      const transition = document.createElement('span');
      const queued = document.createElement('span');
      original.style.gridArea = transition.style.gridArea = queued.style.gridArea = (index + 1) + ' / 1';
      original.style.width = offset(end);
      original.style.setProperty('--wait', 10 + (index * 13 + row * 5) % 25 + '%');

      transition.className = 'scene-switch';
      transition.style.marginLeft = offset(end);
      transition.style.width = offset(sceneChange);

      // The visible window ends at 100%, not necessarily the queued rollout.
      queued.className = 'queued-rollout';
      queued.style.marginLeft = offset(end + sceneChange);
      queued.style.setProperty('--wait', 35 + (index * 7 + row * 11) % 40 + '%');
      groups[row].append(original, transition, queued);
    });
  });

  const duration = 14000;
  let position = reduced.matches ? 100 : 14;
  let active = -1;
  let playing = !reduced.matches;
  let visible = false;
  let frame;
  let previous;

  function draw() {
    chart.style.setProperty('--elapsed', offset(Math.min(position, 100)));
    const stage = position < updateStart ? 0 : position < syncEnd ? 1 : 2;
    if (stage !== active) {
      active = stage;
      phases.forEach((button, i) => {
        button.setAttribute('aria-pressed', i === stage);
        notes[i].hidden = i !== stage;
      });
    }
    finishes.forEach((ends, i) => {
      const done = ends.filter(end => end <= position).length;
      const label = done + '/' + ends.length;
      if (counts[i].textContent !== label) {
        counts[i].textContent = label;
        counts[i].classList.toggle('ready', done === ends.length);
      }
    });
  }

  function tick(now) {
    if (previous !== undefined) position += (now - previous) * 100 / duration;
    if (position > 108) position = 0;
    previous = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    previous = undefined;
    toggle.classList.toggle('running', playing);
    toggle.setAttribute('aria-label', playing ? '暂停 / Pause' : '播放 / Play');
    if (visible && playing && !document.hidden) frame = requestAnimationFrame(tick);
  }

  phases.forEach((button, i) => button.addEventListener('click', () => {
    playing = false;
    position = [37, 53, 86][i];
    draw();
    sync();
  }));
  toggle.addEventListener('click', () => {
    playing = !playing;
    if (playing && position >= 100) position = 0;
    sync();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      playing = false;
      sync();
    }
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(figure);
  document.addEventListener('visibilitychange', sync);
  draw();
  sync();
})();
