// The chapter film and the optional, frame-by-frame samples have separate clocks.
(() => {
  const films = [...document.querySelectorAll('.film-screen video')];
  for (const film of films) {
    const cover = film.parentElement.querySelector('.film-cover');
    const chapters = [...film.closest('figure').querySelectorAll('.film-chapters button')];
    const starts = chapters.map(button => Number(button.dataset.start));

    function sync(current) {
      chapters.forEach((button, i) => {
        const end = starts[i+1] ?? film.duration;
        const active = current >= starts[i] && (current < end || i === chapters.length - 1);
        if (active) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
        const fill = Math.min(1, Math.max(0, (current - starts[i]) / (end - starts[i])));
        button.style.setProperty('--played', (fill || 0) * 100 + '%');
      });
    }

    function playFrom(seconds) {
      const focusPlayer = document.activeElement === cover;
      cover.hidden = true;
      film.controls = true;
      if (focusPlayer) film.focus({preventScroll:true});
      // A cold seek before loadedmetadata sets the default playback start position.
      film.currentTime = seconds;
      film.play().catch(() => {
        // An interrupted seek can reject play(). Leave the native controls usable.
        if (film.error) cover.hidden = false;
      });
    }

    film.controls = false;
    cover.hidden = false;
    cover.onclick = () => playFrom(0);
    if (chapters.length) {
      const syncPosition = () => sync(film.currentTime);
      syncPosition();
      chapters.forEach((button, i) => button.onclick = () => playFrom(starts[i]));
      for (const event of ['seeking', 'seeked', 'loadedmetadata', 'emptied']) {
        film.addEventListener(event, syncPosition);
      }
      // A cut can fall between timeupdate events. Follow the frame presented by the player.
      if (film.requestVideoFrameCallback) {
        function syncFrame(now, {mediaTime}) {
          if (!film.seeking) sync(mediaTime);
          film.requestVideoFrameCallback(syncFrame);
        }
        film.requestVideoFrameCallback(syncFrame);
      } else {
        film.addEventListener('timeupdate', syncPosition);
      }
    }
    film.addEventListener('ended', () => {
      film.controls = false;
      cover.hidden = false;
      film.load(); // Restore the poster instead of covering the closing title.
    });
  }

  const comparison = document.querySelector('#chair-recovery video');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Keep one decoder and one clock for both paths, including on orientation changes.
  const wide = matchMedia('(min-width: 560px)');
  const stacked = {src: comparison.src, poster: comparison.poster};
  function layoutComparison() {
    const source = wide.matches ? comparison.dataset : stacked;
    comparison.closest('figure').classList.toggle('side-by-side', wide.matches);
    const position = comparison.currentTime;
    const playing = !comparison.paused;
    // A still poster represents frame 60. A paused video can also be at frame zero.
    const showPoster = !comparison.readyState && !position && !playing;
    comparison.poster = showPoster ? source.poster : '';
    comparison.src = source.src;
    if (!showPoster) {
      comparison.preload = 'auto';
      comparison.currentTime = position;
    }
    if (playing) comparison.play().catch(() => {});
  }
  if (wide.matches) layoutComparison();
  wide.addEventListener('change', layoutComparison);

  // Reuse the task player controls below the pictures so pausing never hides a path.
  function bindTransport(video, fallbackDuration) {
    const player = video.closest('.demo-player');
    const controls = document.getElementById('recovery-controls').content.firstElementChild.cloneNode(true);
    const play = controls.querySelector('.demo-play');
    const seek = controls.querySelector('input');
    const elapsed = controls.querySelector('.demo-time');
    const total = controls.querySelector('.demo-duration');
    const fullscreen = controls.querySelector('.demo-fullscreen');
    for (const control of [play, seek]) control.setAttribute('aria-controls', video.id);
    seek.setAttribute('aria-label', '播放进度 / Playback position');
    fullscreen.hidden = !document.fullscreenEnabled && !video.webkitEnterFullscreen;
    fullscreen.setAttribute('aria-label', '切换全屏 / Toggle fullscreen');
    fullscreen.onclick = () => {
      if (document.fullscreenElement === player) document.exitFullscreen();
      else if (document.fullscreenEnabled) player.requestFullscreen();
      else video.webkitEnterFullscreen();
    };
    const duration = () => video.duration || fallbackDuration;
    const clock = seconds => seconds.toFixed(1) + ' s';
    function syncControls() {
      const time = video.currentTime;
      const length = duration();
      play.classList.toggle('playing', !video.paused);
      play.setAttribute('aria-label', video.paused ? '播放 / Play' : '暂停 / Pause');
      elapsed.textContent = clock(time);
      total.textContent = clock(length);
      seek.max = length;
      seek.value = time;
      seek.style.setProperty('--played', time / length * 100 + '%');
      seek.setAttribute('aria-valuetext', clock(time) + ' / ' + clock(length));
    }
    play.onclick = video.onclick = () => {
      if (!video.paused) video.pause();
      else video.play().catch(() => {});
    };
    seek.oninput = () => {
      if (!video.readyState) video.preload = 'auto';
      video.currentTime = seek.valueAsNumber;
      syncControls();
    };
    for (const event of ['loadedmetadata', 'timeupdate', 'play', 'pause', 'emptied']) {
      video.addEventListener(event, syncControls);
    }
    player.append(controls);
    video.controls = false;
    syncControls();
    return syncControls;
  }
  bindTransport(comparison, 208 / 24);
  for (const stop of document.querySelectorAll('#chair-note button')) {
    stop.onclick = () => {
      if (!comparison.readyState) comparison.preload = 'auto';
      comparison.currentTime = Number(stop.dataset.seekFrame) / 24;
      if (!reduced.matches) comparison.play().catch(() => {});
    };
  }

  // Use the media clock for both camera views, including scrubbing and looping.
  function bindPhases(video, fps, posterFrame) {
    const groups = [...video.parentNode.querySelectorAll('.recovery-tag')].map(tag =>
      [...tag.querySelectorAll('[data-frame]')]);
    function syncPhase() {
      const frame = video.readyState ? Math.floor(video.currentTime * fps + 1e-5) : posterFrame;
      for (const stages of groups) {
        const phase = stages.findLast(stage => frame >= Number(stage.dataset.frame));
        for (const stage of stages) stage.hidden = stage !== phase;
      }
    }
    for (const event of ['loadeddata', 'timeupdate', 'seeked', 'emptied']) {
      video.addEventListener(event, syncPhase);
    }
  }
  bindPhases(comparison, 24, 60);

  const started = new Set();
  function restoreRecoveryLink() {
    if (!['#pipe-example', '#flow-pipe-example', '#clearance', '#dagger'].includes(location.hash)) return;
    if (location.protocol !== 'file:') history.replaceState(history.state, '', '#execution');
    document.getElementById('execution').scrollIntoView({behavior: 'instant'});
  }
  window.addEventListener('hashchange', restoreRecoveryLink);
  restoreRecoveryLink();

  const players = [...films, comparison];
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const player of players) player.pause();
  });
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting, intersectionRatio} of entries) {
      if (!isIntersecting && !target.matches(':fullscreen')) target.pause();
      // Start once in view. Scrolling back must not override a manual pause.
      if (films.includes(target) || intersectionRatio < .5 || reduced.matches || document.hidden || target.closest('[hidden]')) continue;
      if (!started.has(target)) {
        target.play().catch(() => {}); // The play button remains available.
      }
    }
  }, {threshold: [0, .5]});
  for (const player of players) {
    player.addEventListener('play', () => started.add(player));
    observer.observe(player);
  }
})();
