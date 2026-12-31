(() => {
  'use strict';
  const data = window.mobotAction;
  const host = document.querySelector('#field-atlas');
  const picker = document.querySelector('#source-picker');
  const field = document.querySelector('#action-sources');
  if (!data || !field || !host || !picker) return;
  const en = () => document.documentElement.lang === 'en';
  const t = (cn, english) => en() ? english : cn;
  const source = () => data[t('zh', 'en')];
  const asset = name => /^(assets\/|blob:|https?:|file:)/.test(name) ? name : 'assets/action/' + name;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const icon = id => {
    const paths = {
      play: '<path d="M6 3.5v17l14-8.5z" fill="currentColor" stroke="none"/>',
      pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
      expand: '<path d="M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6"/>',
      close: '<path d="M5 5l14 14M5 19 19 5"/>',
      chevron: '<path d="M9 5l7 7-7 7"/>',
      arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
    };
    return `<svg class="al-icon" viewBox="0 0 24 24" aria-hidden="true">${paths[id]}</svg>`;
  };
  const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"','&quot;');
  const togglePlay = (button, playing, title) => {
    const label = (playing ? t('暂停', 'Pause') : t('播放', 'Play')) + (title || '');
    button.innerHTML = icon(playing ? 'pause' : 'play');
    button.setAttribute('aria-label', label);
    button.title = label;
  };

  const laneNames = () => t(['自采','仿真','互联网'], ['Field','Simulation','Web']);
  let picked = Number(host.dataset.laneIndex);

  // Three exploded levels share the same axonometric projection. The compact
  // selector reuses the drawing of each level without shrinking the labels.
  function sourceSketches() {
    const pt = ([x,y,z=0]) => `${x-y},${((x+y)*.42-z).toFixed(2)}`;
    const path = (points, fill='none', extra='') =>
      `<path d="M${points.map(pt).join(' ')}${fill==='none'?'':'Z'}" fill="${fill}" ${extra}/>`;
    const box = (x,y,z,w,d,h,top='var(--paper)',face='var(--wall, #fafafa)',side='var(--wall-side, #e2e4e4)') => {
      const X=x+w, Y=y+d, H=z+h;
      return path([[x,Y,z],[X,Y,z],[X,Y,H],[x,Y,H]],face) +
        path([[X,Y,z],[X,y,z],[X,y,H],[X,Y,H]],side) +
        path([[x,y,H],[X,y,H],[X,Y,H],[x,Y,H]],top);
    };
    const deck = r => box(-r,-r,-9,2*r,2*r,9,'var(--floor)','var(--edge)','var(--side)');
    const wheel = (x,y) => `<g transform="translate(${pt([x,y,8])}) skewY(17)">
      <ellipse rx="6.4" ry="8.1" fill="var(--ink)"/><ellipse rx="3.6" ry="4.9" fill="var(--paper)"/>
      <circle r="1.1" fill="var(--ink)"/></g>`;
    const robot = deck(31) +
      path([[-19,1,30],[-30,-11],[-30,17]],'var(--green-soft)','stroke="none"') +
      wheel(-12,-12)+wheel(13,-12) +
      box(-16,-10,13,32,20,11) + box(-6,-7,24,16,14,7) +
      path([[-12,1,24],[-12,1,51]],'none','stroke-width="3"') +
      box(-16,-4,49,8,10,6,'var(--paper)','#333','#666') +
      `<circle cx="-15" cy="-56" r="1.3" fill="white" stroke="none"/>` +
      path([[-10,10,18],[-16,12,12],[-12,12,8],[13,12,8],[7,12,14],[12,10,19]],
        'none','stroke-width="4"') + wheel(-12,12)+wheel(13,12);

    const room = deck(40) +
      box(-35,-35,0,3,70,41) + box(-32,-35,0,67,3,41) +
      path([[-32,27,10],[-32,-19,10],[-32,-19,35],[-32,27,35]],'var(--green-soft)') +
      path([[-32,4,10],[-32,4,35]]) +
      path([[9,-32,0],[9,-32,31],[29,-32,31],[29,-32,0]],'var(--paper)') +
      box(-26,-25,0,25,10,18) + box(-26,-15,0,25,11,9) +
      box(-26,-15,0,4,11,13) + box(-5,-15,0,4,11,13) +
      box(-13,9,0,12,10,8,'var(--paper)','var(--floor)') +
      `<g stroke-dasharray="2.3 2" stroke-width="1.1">${box(13,3,0,14,14,20,'transparent','transparent','transparent')}</g>`;

    function building(x,y,h) {
      let walls = box(x,y,0,19,16,h) + box(x+4,y+3,h,10,8,3);
      for (let z=8; z<h-4; z+=10) {
        walls += path([[x+4,y+16,z],[x+14,y+16,z]],'none','stroke-width="2.4" stroke-dasharray="2 2"') +
          path([[x+19,y+3,z],[x+19,y+13,z]],'none','stroke-width="2.4" stroke-dasharray="2 2"');
      }
      return walls;
    }
    const street = deck(49) +
      path([[-49,-10],[49,-10],[49,10],[-49,10]],'var(--paper)') +
      path([[-48,0],[46,0]],'none','stroke-dasharray="6 5"') +
      path([[26,0],[37,0]],'none','stroke-width="14" stroke-dasharray="1.2 2" stroke-linecap="butt"') +
      building(-41,-35,25) + building(-17,-39,39) + building(9,-36,25) +
      box(-17,-6,2,24,12,6) + box(-11,-5,8,12,10,5,'var(--paper)','var(--green-soft)') +
      `<circle cx="-18" cy="-6.5" r="2.6" fill="var(--ink)"/><circle cx="-3" cy="0" r="2.6" fill="var(--ink)"/>` +
      building(-34,17,22) + building(-9,18,31) +
      `<path d="M11 27V11M25 33V18"/><ellipse cx="11" cy="10" rx="6" ry="10" fill="var(--foliage, #d3eae1)"/>
        <ellipse cx="25" cy="16" rx="6" ry="10" fill="var(--foliage, #d3eae1)"/>
        <path d="M56 -9Q45 -23 45 -29a11 11 0 0 1 22 0Q67 -23 56 -9Z" fill="var(--ink)"/>
        <circle cx="56" cy="-29" r="4" fill="var(--paper)" stroke="none"/>`;
    return [robot,room,street].map((drawing,i) =>
      `<g id="al-layer-${i}" stroke="var(--ink)" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.55">${drawing}</g>`).join('');
  }

  const sketches = sourceSketches();
  function compactPicker(names, label) {
    return `<div class="al-compact" role="group" aria-label="${label}">${names.map((name,i) =>
      `<button data-lane="${i}" aria-pressed="${picked===i}"><svg viewBox="-104 -86 208 143" aria-hidden="true"><use href="#al-layer-${i}"/></svg>${name}</button>`
    ).join('')}</div>`;
  }
  function renderPicker() {
    const focused = picker.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
    const names = laneNames();
    const label = t('选择数据来源','Select a data source');
    picker.innerHTML = `<svg class="al-art" viewBox="0 0 330 452" role="group" aria-label="${label}">
      <defs>${sketches}</defs>
      <path d="M46 101 10 371M170 101 206 371" fill="none" stroke="#aaa" stroke-dasharray="3 4"/>
      ${names.map((name,i) => `<g role="button" tabindex="0" aria-pressed="${picked===i}" data-lane="${i}"
          aria-label="${name}" transform="translate(0 ${[94,231,370][i]})">
        <rect class="al-hit" x="3" y="-83" width="324" height="135" rx="9" fill="transparent"/>
        <use class="al-drawing" x="108" href="#al-layer-${i}"/>
        <path d="M${170+i*18} 0H218" stroke="currentColor"/><circle cx="${170+i*18}" r="2.7" fill="currentColor"/>
        <path class="al-focus" d="M225 18h88"/>
        <text x="269" y="1" text-anchor="middle" dominant-baseline="central">${name}</text>
      </g>`).join('')}
    </svg>
    ${compactPicker(names,label)}`;
    if (focused) [...picker.querySelectorAll('[aria-pressed=true]')].find(b=>b.getClientRects().length)?.focus({preventScroll:true});
  }

  function createRecordings(lab) {
    let inView = false;
    const el = selector => lab.querySelector(selector);
    const clips = () => lab.querySelectorAll('.al-screen video');
    function pauseVideo() { clips().forEach(clip => clip.pause()); }
    function startVideo() {
      if (lab.hidden || !inView || document.hidden || dialog.open) return;
      clips().forEach(clip => {
        if (!reduced.matches && !clip.hasAttribute('data-paused')) clip.play().catch(() => {});
      });
    }

    function mountMedia(media, record) {
      const [label,poster,video] = record;
      media.innerHTML = `<img src="${asset(poster)}" alt="${esc(label)}" loading="lazy"/>
        <button class="al-expand" aria-label="${t('放大','Expand ')}${esc(label)}">${icon('expand')}</button>`;
      media.querySelector('.al-expand').onclick = () => showMedia(record, media.querySelector('video')?.currentTime);
      if (video) {
        const clip = document.createElement('video');
        clip.muted = clip.playsInline = clip.loop = true;
        clip.preload = 'none';
        clip.poster = asset(poster);
        clip.src = asset(video);
        clip.setAttribute('aria-label', label);
        const control = document.createElement('button');
        const update = () => togglePlay(control, !clip.paused, ' ' + label);
        control.className = 'al-video';
        clip.onplay = clip.onpause = update;
        clip.onerror = () => {
          if (!lab.contains(clip)) return;
          clip.remove();
          control.remove();
        };
        control.onclick = () => {
          if (clip.paused) {
            clip.removeAttribute('data-paused');
            clip.play().catch(() => {});
          } else {
            clip.setAttribute('data-paused', '');
            clip.pause();
          }
        };
        media.append(clip,control);
        update();
      }
    }

    let routeIndex = 0;
    function showRobot(card) {
      const route = robotRoutes[routeIndex];
      const label = t(...route.label);
      const file = 'assets/navdata/capture/' + route.id;
      const media = card.querySelector('.al-screen');
      media.querySelector('video')?.pause();
      media.classList.toggle('al-dual', route.id === 'c01');
      mountMedia(media, [label, file + '.jpg', file + '.webm']);
      card.querySelector('.al-route-name').textContent = label;
      const followScene = {
        c09: t('行人转向台阶，机器人跟着左转。', 'The robot follows the pedestrian toward the steps. '),
      }[route.id] || '';
      media.classList.toggle('al-follow', Boolean(followScene));
      const position = route.pose === 'slam'
        ? t('绿点标出激光 SLAM 记录的机身位置。', 'The green dot shows the robot’s LiDAR SLAM position.')
        : t('绿点标出轮式里程计记录的机身位置。', 'The green dot shows the robot’s position from wheel odometry.');
      card.querySelector('.al-note').textContent = followScene + position + (route.id === 'c01'
        ? t('放大可同时看到机身和手柄。', ' Expand to see the robot and controller together.') : '');

      // Positions come from the matching source frame, including stops and turns.
      const clip = media.querySelector('video');
      media.insertAdjacentHTML('beforeend', `<svg class="al-track" viewBox="0 0 100 100" aria-hidden="true">
        <polyline points="${route.path.join(' ')}"/>
        <circle r="8"/>
      </svg>`);
      const dot = media.querySelector('.al-track circle');
      function update(seconds) {
        const frame = Math.min(route.path.length - 1, Math.round(seconds * route.fps));
        const [x, y] = route.path[frame];
        dot.setAttribute('cx', x);
        dot.setAttribute('cy', y);
      }
      update(route.coverTime);
      if (clip.requestVideoFrameCallback) {
        const follow = (_, {mediaTime}) => {
          if (!media.isConnected || !media.contains(clip)) return;
          update(mediaTime);
          clip.requestVideoFrameCallback(follow);
        };
        clip.requestVideoFrameCallback(follow);
      } else {
        clip.onloadeddata = clip.ontimeupdate = () => update(clip.currentTime);
      }
    }

    function renderLab() {
      pauseVideo();
      const [cart, night] = source().field;
      const titles = t(['真机采集','推车采集'], ['Robot','Sensor cart']);
      const notes = [
        '', t('结合图像和惯性数据还原相机轨迹。夜间测试中，彩色点标出随后 5 秒的路径。',
          'Visual-inertial odometry tracks the camera. The dots trace its next five seconds in a night test.')
      ];
      function controls(i) {
        if (i === 1) return `<button class="al-rig" aria-haspopup="dialog">${t('查看设备','View rig')} ${icon('arrow')}</button>`;
        return `<div class="al-routes">
          <button type="button" aria-label="${t('上一段真机采集','Previous robot recording')}">${icon('chevron')}</button>
          <span class="al-route-name" aria-live="polite"></span>
          <button type="button" aria-label="${t('下一段真机采集','Next robot recording')}">${icon('chevron')}</button>
        </div>`;
      }
      lab.innerHTML = `<div class="al-pair">${titles.map((title,i) => `
        <div class="al-recording" role="group" aria-label="${esc(title)}">
          <div class="al-screen"></div>
          <div class="al-copy">
            <strong>${esc(title)}</strong>
            ${controls(i)}
            <span class="al-note">${notes[i]}</span>
          </div>
        </div>`).join('')}</div>`;
      const card = el('.al-recording');
      showRobot(card);
      el('.al-routes').querySelectorAll('button').forEach((button, i) => {
        button.onclick = () => {
          routeIndex = (routeIndex + (i ? 1 : -1) + robotRoutes.length) % robotRoutes.length;
          showRobot(card);
          startVideo();
        };
      });
      mountMedia(el('.al-recording:last-child .al-screen'), night);
      el('.al-rig').onclick = () => showMedia([
        t('采集推车 · 设备照片与夜间测试来自不同记录','Sensor cart · Equipment photo from a separate recording'),
        cart[1]
      ]);
      startVideo();
    }

    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) startVideo();
      else pauseVideo();
    }).observe(lab);

    function refresh() {
      if (lab.hidden) {
        pauseVideo();
        lab.replaceChildren();
      } else renderLab();
    }
    return {pause:pauseVideo, refresh, resume:startVideo};
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'al-modal';
  document.body.append(dialog);
  const recordings = createRecordings(field);
  function showMedia([label,poster,video], at=0) {
    recordings.pause();
    dialog.setAttribute('aria-label', label);
    dialog.innerHTML = `<div><strong>${esc(label)}</strong>
      <button class="al-round" aria-label="${t('关闭','Close')}">${icon('close')}</button></div>
      <div class="al-expanded">${video ? `<video muted controls playsinline autoplay loop src="${asset(video)}" poster="${asset(poster)}"></video>` :
        `<img src="${asset(poster)}" alt="${esc(label)}" />`}</div>`;
    dialog.querySelector('button').onclick = () => dialog.close();
    const enlarged = dialog.querySelector('video');
    if (enlarged && at) enlarged.onloadedmetadata = () => {
      if (at < enlarged.duration - .05) enlarged.currentTime = at;
    };
    dialog.showModal();
    const img = dialog.querySelector('img');
    if (img) img.onclick = () => img.classList.toggle('al-zoom');
  }
  dialog.onclose = () => { dialog.replaceChildren(); recordings.resume(); };
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };

  host.addEventListener('sourcechange', ({detail}) => {
    if (picked !== detail.lane) {
      picked = detail.lane;
      for (const option of picker.querySelectorAll('[data-lane]'))
        option.setAttribute('aria-pressed', Number(option.dataset.lane) === picked);
    }
    recordings.refresh();
  });
  picker.addEventListener('keydown', e => {
    if (e.target.matches('g[data-lane]') && ['Enter',' '].includes(e.key)) {
      e.preventDefault();
      e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    }
  });

  renderPicker();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) recordings.pause();
    else recordings.resume();
  });
  new MutationObserver(() => {
    renderPicker();
    recordings.refresh();
  }).observe(document.documentElement,{attributes:true, attributeFilter:['lang']});
})();
