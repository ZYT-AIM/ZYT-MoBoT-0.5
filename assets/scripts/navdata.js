// The article owns the language and chapter navigation. Each example keeps its own playback state.
(() => {
  'use strict';

  const base = 'assets/navdata/';
  const renderers = [];
  const label = (id, zh, en) => $(id).setAttribute('aria-label', text(zh, en));
  const pair = value => text(...value);

  // Keep the controls in place so a mouse click never forces keyboard focus styling.
  function optionsFor(root, labels, active, select) {
    labels.forEach((name, i) => {
      const b = root.children[i] || root.appendChild(document.createElement('button'));
      if (b.textContent !== name) b.textContent = name;
      b.setAttribute('aria-pressed', i === active);
      b.onclick = () => select(i);
    });
  }
  function revealTile(root, selected) {
    if (!selected || root.scrollWidth <= root.clientWidth) return;
    const left = selected.offsetLeft;
    if (left < root.scrollLeft) root.scrollLeft = left;
    if (left + selected.offsetWidth > root.scrollLeft + root.clientWidth)
      root.scrollLeft = left + selected.offsetWidth - root.clientWidth;
  }
  function bindRail(strip, previous, next) {
    function sync() {
      previous.disabled = strip.scrollLeft < 1;
      next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
    }
    function page(direction) {
      strip.scrollBy({
        left: direction * strip.clientWidth,
        behavior: reducedMotion.matches ? 'instant' : 'smooth'
      });
    }
    previous.onclick = () => page(-1);
    next.onclick = () => page(1);
    strip.addEventListener('scroll', sync);
    new ResizeObserver(() => {
      revealTile(strip, strip.querySelector('[aria-pressed=true]'));
      sync();
    }).observe(strip);
    return sync;
  }
  function thumbnails(root, items, active, select) {
    optionsFor(root, items.map(item => item.title), active, select);
    items.forEach(({src}, i) => {
      if (root.children[i].firstElementChild) return;
      const preview = document.createElement('span');
      const img = new Image();
      img.alt = '';
      img.loading = 'lazy';
      img.src = base + src;
      preview.append(img);
      root.children[i].prepend(preview);
    });
    // Reveal the selected thumbnail without scrolling the article.
    const selected = root.children[active];
    revealTile(root, selected);
  }
  function near(el, callback) {
    const ob = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      ob.disconnect();
      callback();
    }, {
      rootMargin: '220px'
    });
    ob.observe(el);
  }
  function pauseWhenHidden(el, stop) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop();
    }).observe(el);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
    });
  }

  const host = $('#field-atlas');
  const frame = host.querySelector('iframe');
  const picker = $('#source-picker');
  const fieldTabs = $('#field-tabs');
  const groups = [
    {
      name: ['自采', 'Field capture'],
      assets: [
        ['robot', 'action-sources', '轨迹采集', 'Trajectories'],
      ]
    }, {
      name: ['仿真', 'Simulation'],
      assets: [
        ['gs', 'data-gs', '3DGS', '3DGS'],
        ['mesh', 'data-sim-sample', '3D Mesh', '3D Mesh'],
      ]
    }, {
      name: ['互联网', 'Web'],
      assets: [
        ['street', 'data-street', '全球街景', 'Street views'],
        ['ego', 'ego-replay', 'Ego 视频', 'Ego video'],
      ]
    }
  ];
  const fragment = key => key === 'robot' ? '#action-pyramid' : '#data-' + key;
  // Start on the default source's first tab unless a deep link selects a sample.
  let lane = Number(host.dataset.laneIndex);
  let mode = groups[lane].assets[0][0], hasEntered = false;
  let interactive = false;
  function activate(key, fromButton = false, openDetail = false) {
    const next = groups.findIndex(g => g.assets.some(([k]) => k === key));
    if (next < 0) return;
    lane = next;
    mode = key;
    interactive = openDetail && !!selection(key)?.model;
    const index = groups[lane].assets.findIndex(([k]) => k === key);
    const panel = panelFor(key, groups[lane].assets[index][1]);
    const showClip = panel === 'data-sim-sample';
    pendingPlay = showClip || key === 'ego';
    if (!showClip) clip.pause();
    if (key !== 'ego') egoFilm.pause();
    for (const fig of host.querySelectorAll('.nd-viewer > figure')) fig.hidden = fig.id !== panel;
    host.dataset.mode = key;
    host.dataset.laneIndex = lane;
    if (fromButton && location.protocol !== 'file:') {
      const hash = key === 'street' ? streetHash(cities[cityIndex][0], chinaOnly)
        : fragment(key) + (selection(key)?.suffix || '');
      history.replaceState(history.state, '', hash);
    }
    host.dispatchEvent(new CustomEvent('sourcechange', {detail: {lane}}));
    renderSources();
  }
  picker.addEventListener('click', e => {
    const tier = e.target.closest('[data-lane]');
    if (tier) activate(groups[+tier.dataset.lane].assets[0][0], true);
  });

  function renderSourceTabs() {
    const group = groups[lane];
    const choices = [...group.assets];
    if (selection(mode)?.model) {
      const panel = group.assets.find(([key]) => key === mode)[1];
      choices.push(interactive ? ['view', 'data-sim-sample', '返回视频', 'Video']
        : ['view', panel, '交互模型', '3D model']);
    }
    fieldTabs.setAttribute('aria-label', pair(group.name));
    if (choices.length === 1) {
      const title = document.createElement('strong');
      title.textContent = text(choices[0][2], choices[0][3]);
      fieldTabs.replaceChildren(title);
      return;
    }
    fieldTabs.querySelector('strong')?.remove();
    const active = choices.findIndex(([key]) => key === mode);
    while (fieldTabs.children.length > choices.length) fieldTabs.lastElementChild.remove();
    optionsFor(fieldTabs, choices.map(([,, zh, en]) => text(zh, en)), active, i => {
      const key = choices[i][0];
      if (key === 'view') activate(mode, true, !interactive);
      else activate(key, true);
    });
    choices.forEach(([key,panel], i) => {
      const tab = fieldTabs.children[i];
      tab.dataset.source = key;
      tab.setAttribute('aria-label', tab.textContent);
      tab.setAttribute('aria-controls', panelFor(key, panel));
      if (key === 'view') tab.removeAttribute('aria-pressed');
    });
  }
  function renderSources() {
    renderSourceTabs();
    frame.title = text('3DGS 场景与实例标注', '3D Gaussian scenes with object annotations');
    rail.hidden = !selection(mode);
    if (!rail.hidden) showCollection();
    if (mode === 'street') showStreet();
    markSection();
  }
  function fromHash() {
    // Older links to retired examples still lead to their original sections.
    const sections = {
      '#data-illustration': '#sources',
      '#source-explorer': '#sources',
      '#learning': '#sources',
      '#waypoint-test': '#sources',
      '#point-goals': '#sources',
      '#triview': '#sources',
      '#scenes': '#sources',
      '#scene-gallery': '#sources',
      '#scene-scale': '#sources',
      '#scene-grid': '#sources',
      '#action-replay': '#sources',
      '#action-rebuild': '#sources',
      '#action-g1': '#sources'
    };
    if (sections[location.hash]) {
      const target = sections[location.hash];
      const align = () => {
        if (sections[location.hash] === target) {
          $(target).scrollIntoView({ block: 'start', behavior: 'instant' });
        }
      };
      // The source viewer fills in on the first render.
      if (!host.dataset.mode) requestAnimationFrame(() => document.fonts.ready.then(align));
      else align();
      return;
    }
    const aliases = {
      '#action-sources': '#action-pyramid',
      '#data-pyramid': '#action-pyramid',
      '#data-cart': '#action-pyramid',
      '#data-vio': '#action-pyramid',
      '#data-door': '#action-pyramid',
      '#data-meeting': '#action-pyramid',
      '#data-views': '#action-pyramid',
      '#data-front': '#action-pyramid',
      '#data-right': '#action-pyramid',
      '#data-rear': '#action-pyramid',
      '#data-geometry': '#data-street',
      '#data-pano': '#data-street',
      '#data-gs-tongfa': '#data-gs-office',
      '#data-mesh-qianmen': '#data-mesh',
      '#data-mesh-mixc': '#data-mesh',
      '#data-mesh-versailles': '#data-mesh',
      '#data-mesh-office': '#data-mesh',
      '#data-mesh-bridge': '#data-mesh',
      '#data-mesh-gifts': '#data-mesh',
      '#data-mesh-music': '#data-mesh',
      '#data-mesh-tower': '#data-mesh',
      '#ego-walk': '#data-ego',
      '#ego-replay': '#data-ego'
    };
    let hash = (aliases[location.hash] || location.hash)
      .replace(/^(#data-(?:gs|mesh))-(?:workshop|classroom|seminar)(?:-compare)?$/, '$1');
    const chinaLink = hash === '#data-street-cn' || hash.startsWith('#data-street-cn-');
    const city = hash === '#data-street-cn' || hash === '#data-street' ? 0
      : cities.findIndex(([id]) => hash === streetHash(id, chinaLink));
    if (city >= 0) {
      hash = '#data-street';
      chinaOnly = chinaLink && china.has(city);
      cityIndex = city;
    }
    const keys = groups.flatMap(g => g.assets.map(([key]) => key));
    const key = keys.find(k => hash === fragment(k) ||
      catalog[k]?.some(entry => hash === fragment(k) + entry.suffix));
    if (!key) return;
    if (catalog[key]) {
      chosen[key] = hash === fragment(key) ? 0
        : catalog[key].findIndex(entry => hash === fragment(key) + entry.suffix);
    }
    activate(key);
    if (location.hash === '#action-pyramid') return;
    host.scrollIntoView({
      block: 'start',
      behavior: 'instant'
    });
  }
  window.addEventListener('hashchange', fromHash);
  near(host, () => {
    hasEntered = true;
    renderSources();
  });
  renderers.push(renderSources);

  // Keep the globe and the thumbnail rail in the same city order.
  const cities = [
    ['guangzhou', '广州', 'Guangzhou', '中国 · 亚洲', 'China · Asia', [113.264, 23.124]],
    ['beijing', '北京', 'Beijing', '中国 · 亚洲', 'China · Asia', [116.405, 39.91]],
    ['hongkong', '香港', 'Hong Kong', '中国 · 亚洲', 'China · Asia', [114.169, 22.315]],
    ['tokyo', '东京', 'Tokyo', '日本 · 亚洲', 'Japan · Asia', [139.76, 35.67]],
    ['boston', '波士顿', 'Boston', '美国 · 北美洲', 'USA · North America', [-71.08, 42.34]],
    ['lima', '利马', 'Lima', '秘鲁 · 南美洲', 'Peru · South America', [-77.03, -12.05]],
    ['shanghai', '上海', 'Shanghai', '中国 · 亚洲', 'China · Asia', [121.443, 31.219]],
    ['chongqing', '重庆', 'Chongqing', '中国 · 亚洲', 'China · Asia', [106.592, 29.562]],
    ['shangrila', '香格里拉', 'Shangri-La', '中国 · 亚洲', 'China · Asia', [99.7, 27.82]],
    ['vienna', '维也纳', 'Vienna', '奥地利 · 欧洲', 'Austria · Europe', [16.37, 48.21]],
    ['kampala', '坎帕拉', 'Kampala', '乌干达 · 非洲', 'Uganda · Africa', [32.58, 0.35]],
    ['sydney', '悉尼', 'Sydney', '澳大利亚 · 大洋洲', 'Australia · Oceania', [151.21, -33.86]],
    ['hangzhou', '杭州', 'Hangzhou', '中国 · 亚洲', 'China · Asia', [120.16, 30.258]],
    ['chengdu', '成都', 'Chengdu', '中国 · 亚洲', 'China · Asia', [104.078, 30.661]],
    ['lijiang', '丽江', 'Lijiang', '中国 · 亚洲', 'China · Asia', [100.238, 26.873]],
    ['dubaimarina', '迪拜', 'Dubai', '阿联酋 · 亚洲', 'UAE · Asia', [55.144, 25.083]],
    ['saopaulo', '圣保罗', 'São Paulo', '巴西 · 南美洲', 'Brazil · South America', [-46.703, -23.562]],
    ['moscow', '莫斯科', 'Moscow', '俄罗斯 · 欧洲', 'Russia · Europe', [37.577, 55.687]],
    ['chicago', '芝加哥', 'Chicago', '美国 · 北美洲', 'USA · North America', [-87.651, 41.845]],
    ['tarawa', '塔拉瓦', 'Tarawa', '基里巴斯 · 大洋洲', 'Kiribati · Oceania', [172.92, 1.354]],
    ['tangier', '丹吉尔', 'Tangier', '摩洛哥 · 非洲', 'Morocco · Africa', [-5.8, 35.771]],
    ['kathmandu', '加德满都', 'Kathmandu', '尼泊尔 · 亚洲', 'Nepal · Asia', [85.309, 27.713]],
    ['london', '伦敦', 'London', '英国 · 欧洲', 'UK · Europe', [-0.157, 51.512]],
    ['buenosaires', '布宜诺斯艾利斯', 'Buenos Aires', '阿根廷 · 南美洲', 'Argentina · South America', [-58.38, -34.6]],
    ['sf', '旧金山', 'San Francisco', '美国 · 北美洲', 'USA · North America', [-122.411, 37.773]],
    ['christchurch', '基督城', 'Christchurch', '新西兰 · 大洋洲', 'New Zealand · Oceania', [172.634, -43.533]],
    ['dakar', '达喀尔', 'Dakar', '塞内加尔 · 非洲', 'Senegal · Africa', [-17.459, 14.708]],
    ['bangkok', '曼谷', 'Bangkok', '泰国 · 亚洲', 'Thailand · Asia', [100.436, 13.737]],
    ['bengaluru', '班加罗尔', 'Bengaluru', '印度 · 亚洲', 'India · Asia', [77.59, 12.97]],
    ['rome', '罗马', 'Rome', '意大利 · 欧洲', 'Italy · Europe', [12.513, 41.89]],
    ['lapaz', '拉巴斯', 'La Paz', '玻利维亚 · 南美洲', 'Bolivia · South America', [-68.139, -16.493]],
    ['vancouver', '温哥华', 'Vancouver', '加拿大 · 北美洲', 'Canada · North America', [-123.141, 49.263]],
    ['melbourne', '墨尔本', 'Melbourne', '澳大利亚 · 大洋洲', 'Australia · Oceania', [145.089, -37.825]],
    ['capetown', '开普敦', 'Cape Town', '南非 · 非洲', 'South Africa · Africa', [18.416, -33.922]],
    ['singapore', '新加坡', 'Singapore', '新加坡 · 亚洲', 'Singapore · Asia', [103.846, 1.286]],
    ['ulanbator', '乌兰巴托', 'Ulaanbaatar', '蒙古 · 亚洲', 'Mongolia · Asia', [106.887, 47.91]],
    ['stockholm', '斯德哥尔摩', 'Stockholm', '瑞典 · 欧洲', 'Sweden · Europe', [18.07, 59.33]],
    ['bogota', '波哥大', 'Bogotá', '哥伦比亚 · 南美洲', 'Colombia · South America', [-74.08, 4.607]],
    ['centrohabana', '哈瓦那', 'Havana', '古巴 · 北美洲', 'Cuba · North America', [-82.37, 23.135]],
    ['addisababa', '亚的斯亚贝巴', 'Addis Ababa', '埃塞俄比亚 · 非洲', 'Ethiopia · Africa', [38.745, 9.033]],
    ['astana', '阿斯塔纳', 'Astana', '哈萨克斯坦 · 亚洲', 'Kazakhstan · Asia', [71.436, 51.169]],
    ['manila', '马尼拉', 'Manila', '菲律宾 · 亚洲', 'Philippines · Asia', [121.079, 14.605]],
    ['reykjavik', '雷克雅未克', 'Reykjavík', '冰岛 · 欧洲', 'Iceland · Europe', [-21.921, 64.133]],
    ['guatemalacity', '危地马拉城', 'Guatemala City', '危地马拉 · 北美洲', 'Guatemala · North America', [-90.516, 14.617]],
    ['accra', '阿克拉', 'Accra', '加纳 · 非洲', 'Ghana · Africa', [-0.194, 5.552]],
    ['varanasi', '瓦拉纳西', 'Varanasi', '印度 · 亚洲', 'India · Asia', [83.017, 25.315]],
    ['austin', '奥斯汀', 'Austin', '美国 · 北美洲', 'USA · North America', [-97.733, 30.424]],
    ['antananarivo', '塔那那利佛', 'Antananarivo', '马达加斯加 · 非洲', 'Madagascar · Africa', [47.538, -18.917]],
    ['xiamen', '厦门', 'Xiamen', '中国 · 亚洲', 'China · Asia', [118.081, 24.48]],
    ['wuhan', '武汉', 'Wuhan', '中国 · 亚洲', 'China · Asia', [114.25, 30.553]],
    ['xian', '西安', 'Xi’an', '中国 · 亚洲', 'China · Asia', [108.939, 34.265]],
    ['macau', '澳门', 'Macao', '中国 · 亚洲', 'China · Asia', [113.549, 22.203]],
    ['taipei', '台北', 'Taipei', '中国 · 亚洲', 'China · Asia', [121.511, 24.988]],
    ['taichung', '台中', 'Taichung', '中国 · 亚洲', 'China · Asia', [120.683, 24.148]]
  ];
  const china = new Set(cities.flatMap((city, index) => city[3] === '中国 · 亚洲' ? [index] : []));
  const chinaView = {indices:china, lon:111, lat:31, zoom:4.25};
  let chinaOnly = false;
  const streetHash = (id, local) => '#data-street-' + (local ? 'cn-' : '') + id;
  let cityIndex = 0;
  const photo = $('#street-photo');
  const pois = $('#street-pois');
  function syncPoints() {
    // While loading, the browser can still be painting the preceding city.
    pois.hidden = !photo.complete || !photo.naturalWidth || photo.currentSrc !== photo.src;
  }
  photo.addEventListener('load', syncPoints);
  photo.addEventListener('error', syncPoints);

  function showPoint(active) {
    for (const button of pois.children) button.setAttribute('aria-expanded', button === active);
  }
  let selectedPoint;
  pois.onfocusout = () => showPoint(selectedPoint);
  pois.onkeydown = e => {
    if (e.key === 'Escape') {
      selectedPoint = null;
      showPoint(null);
    }
  };
  function showPhoto(id, city) {
    const {frame, points} = streetMarks[id];
    const src = base + 'street/' + id + '-' + frame + '.jpg';
    const first = points[0], last = points[points.length - 1];
    $('#street-caption').textContent = text(
      `圆点标出「${first[2]}」和「${last[2]}」等地标的位置，帮助模型把名称与画面中的地点对应起来。`,
      `The dots help the model match names like “${first[3]}” and “${last[3]}” to locations in the image.`
    );
    photo.alt = text(city + '街景', 'Street view in ' + city);
    if (photo.getAttribute('src') !== src) photo.src = src;
    $('#street-full').href = src;
    label('#street-pois', '街景地标', 'Points of interest');
    pois.replaceChildren(...points.map(([x, y, zh, en]) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.style.left = x + '%';
      dot.style.top = y + '%';
      dot.classList.toggle('below', y < 31);
      dot.classList.toggle('near-left', x < 32);
      dot.classList.toggle('near-right', x >= 65);
      dot.setAttribute('aria-label', text(zh, en));
      dot.setAttribute('aria-expanded', 'false');
      dot.onpointerenter = e => {
        if (e.pointerType === 'mouse') showPoint(dot);
      };
      dot.onpointerleave = e => {
        if (e.pointerType === 'mouse') showPoint(pois.querySelector(':focus-visible') || selectedPoint);
      };
      dot.onfocus = () => { if (dot.matches(':focus-visible')) showPoint(dot); };
      dot.onclick = () => {
        selectedPoint = dot;
        showPoint(dot);
      };
      return dot;
    }));
    selectedPoint = pois.firstElementChild;
    showPoint(selectedPoint);
    syncPoints();
  }
  const cityStrip = $('#street-cities');
  const syncCityRail = bindRail(cityStrip, $('#cities-prev'), $('#cities-next'));
  let centerGlobe;
  function chooseCity(index) {
    cityIndex = index;
    if (location.protocol !== 'file:') history.replaceState(history.state, '', streetHash(cities[index][0], chinaOnly));
    showStreet(true);
  }
  function showStreet(recenter = false) {
    if (!centerGlobe) {
      centerGlobe = createStreetGlobe($('#street-globe'), cities.map(c => c[5]), chooseCity);
    }
    centerGlobe(cityIndex, cities.map(city => text(city[1], city[2])), recenter, chinaOnly ? chinaView : null);
    if (chinaOnly) label('#street-globe canvas', '中国街景分布', 'Street views in China');
    else label('#street-globe canvas', '拖动或用方向键旋转地球，按 Home 回到所选城市', 'Drag or use the arrow keys to rotate. Press Home to return to the selected city.');
    label('#street-scope', '街景范围', 'Street view coverage');
    const scope = [text('全球', 'World') + ' ' + cities.length, text('中国', 'China') + ' ' + china.size];
    optionsFor($('#street-scope'), scope, Number(chinaOnly), i => {
      chinaOnly = i === 1;
      chooseCity(chinaOnly && !china.has(cityIndex) ? 0 : cityIndex);
    });
    thumbnails(cityStrip, cities.map(city => ({
      title: text(city[1], city[2]),
      src: 'street/' + city[0] + '.webp?frame=' + streetMarks[city[0]].frame
    })), cityIndex, chooseCity);
    [...cityStrip.children].forEach((button, i) => {
      button.hidden = chinaOnly && !china.has(i);
      button.title = text(cities[i][1], cities[i][2]);
    });
    revealTile(cityStrip, cityStrip.children[cityIndex]);
    const [id, zh, en, region, regionEN] = cities[cityIndex];
    syncCityRail();
    label('#street-cities', '选择城市', 'Select a city');
    label('#cities-prev', '上一组城市', 'Previous cities');
    label('#cities-next', '下一组城市', 'More cities');
    showPhoto(id, text(zh, en));
    label('#street-full', '打开街景原图', 'Open original image');
    $('#street-full').title = $('#street-full').getAttribute('aria-label');
    $('#street-region').textContent = text(region, regionEN);
    $('#street-title').textContent = text(zh, en);
  }
  cityStrip.onkeydown = e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const step = e.key === 'ArrowRight' ? 1 : -1;
    let index = [...cityStrip.children].indexOf(e.target);
    do index = (index + step + cities.length) % cities.length;
    while (cityStrip.children[index].hidden);
    chooseCity(index);
    cityStrip.children[index].focus({preventScroll:true});
  };

  const egoFilm = $('#ego-film');
  pauseWhenHidden(egoFilm, () => egoFilm.pause());

  // Each scene opens on the same filmstrip. Only load the interactive model on request.
  const simStrip = $('#sim-scenes');
  const clip = $('#sim-clip');
  const chosen = {gs:0, mesh:0, ego:0};
  const originals = window.mobotAction.zh.world;
  function tour(key, title, heading, caption, model, original) {
    const suffix = key.slice(key.indexOf('-'));
    if (model) model = {...model, suffix, title};
    const stem = base + (original ? suffix.slice(1) : 'tours/' + key);
    const video = original ? 'assets/action/' + original[2] : stem + '.webm';
    const poster = original ? 'assets/action/' + original[1] : stem + '.jpg';
    return {suffix, title, heading, caption, model, video, poster, stem};
  }
  const catalog = {
    ego: egoScenes.map(scene => ({
      ...scene, suffix:'-' + scene.id,
      video:scene.id === 'night' ? base + 'turn.mp4' : base + 'tours/ego-' + scene.id + '.webm',
      poster:base + 'routes/' + scene.id + '.jpg'
    })),
    gs: [
      tour('gs-office', ['写字楼','Office plaza'],
        ['写字楼连廊如何从高斯点变成完整画面？','How do Gaussian splats form a view of the walkway?'],
        ['留意弧形连廊的边缘和玻璃幕墙上的反光。',
         'Watch the edges of the curved walkway and the reflections on the glass facade.'], null, originals[0]),
      tour('gs-silk', ['红砖厂房','Factory yard'],
        ['红砖墙上的拱门在哪儿？','Where is the arch in the brick wall?'],
        ['从餐车前沿着浅色小路向右看，拱门就在路灯后面。','Follow the pale path from the food cart to the arch behind the lamp.']),
      tour('gs-planters', ['街边花坛','Flower beds'],
        ['花坛把哪两片区域分开了？','What does the flower bed separate?'],
        ['花坛这一侧是人行道，另一侧停满了电动车。','The flower bed separates the sidewalk from a row of parked scooters.']),
      tour('gs-xiandong', ['高架路口','Overpass'],
        ['怎么走到高架桥下？','How do you reach the path under the overpass?'],
        ['斑马线从两个花坛之间穿过，正对着桥下的步道。','The crossing runs between two planters to the path under the bridge.']),
      tour('gs-harbour', ['滨水步道','Promenade'],
        ['沿水边往前走，哪里变窄了？','Where does the waterfront path narrow?'],
        ['左侧是绿化带，右侧店外的高脚椅占去了一部分路面。','Stools outside the shops narrow the gap beside the planted strip.']),
      tour('gs-gallery', ['艺术展馆','Gallery'],
        ['隔着玻璃，能看清展柜里的藏品吗？','What comes into view behind the glass?'],
        ['沿展厅向前，观察玻璃反光与柜内展品的轮廓。','Move toward the cases and compare reflections on the glass with the objects inside.'], {id:2}),
      tour('gs-workspace', ['开放办公区','Open office'],
        ['两排工位之间，哪里可以通行？','Where is the aisle between the desks?'],
        ['对照椅背和桌沿，观察座椅占用了多少过道空间。','Compare chair backs with desk edges to see how far the chairs extend into the aisle.'], {id:7}),
      tour('gs-games', ['棋牌室','Game room'],
        ['靠近牌桌时，椅背挡住了什么？','What does the chair hide as the camera approaches?'],
        ['从椅背旁经过，观察桌面和边几的相对位置。','Watch the table and the side table come into view beside the chair.'], {id:8}),
      tour('gs-showroom', ['汽车展厅','Showroom'],
        ['展车和入口之间还留有多少空间？','How much space separates the cars from the entrance?'],
        ['沿展厅向前，对照车身、玻璃门和楼梯的位置。','Approach the cars and compare their positions with the glass doors and the stairs.'], {id:5})
    ],
    mesh: [
      tour('mesh-gardens', ['园区步道','Park path'],
        ['绕过花坛后，步道向哪边转？','Which way does the path turn?'],
        ['沿地面上的黄色引导线向前，步道在树旁向右转。','The yellow strip follows the path as it bends to the right by the trees.']),
      tour('mesh-arcade', ['高架步廊','Arcade'],
        ['桥下的人行道在哪一侧？','Which side of the road has a sidewalk?'],
        ['左侧的黄色引导线沿着花坛一直延伸到路口。','The tactile paving on the left runs past the planter toward the crossing.']),
      tour('mesh-boulevard', ['林荫大道','Boulevard'],
        ['沿街向前，步道和车道之间隔着什么？','What separates the path from traffic?'],
        ['左侧有一排树把步道和车道分开，右侧是沿街的商铺。','Trees line the road on the left. Shop entrances face the path on the right.']),
      tour('mesh-apartment', ['客餐厅','Apartment'],
        ['从沙发走向餐桌，哪里可以通过？','Where is the gap between the sofa and the dining table?'],
        ['向右转，留意沙发扶手和餐椅之间的空隙。','Look between the arm of the sofa and the nearest dining chair as the view turns right.']),
      tour('mesh-concourse', ['商业通廊','Concourse'],
        ['绕过立柱后，店门口还有哪些障碍？','What comes into view beyond the pillar?'],
        ['沿通廊靠近店面，观察广告牌、推车和桌椅的位置。','Watch the sign, cart and tables as the camera approaches the storefront.']),
      tour('mesh-gym', ['健身房','Gym'],
        ['沙袋和跑步机之间，地面上有什么？','What lies between the punching bag and the treadmills?'],
        ['靠近沙袋，沿支架向下看，找到伸入过道的底座。','Follow the frame down to the support extending into the aisle.']),
      tour('mesh-lecture', ['阶梯教室','Lecture hall'],
        ['从后排到讲台，哪条过道最直接？','Which aisle leads straight to the lectern?'],
        ['沿中间的过道向前，两侧的桌椅逐渐退出视野。','As the camera moves down the center aisle, the desks pass out of view.']),
      tour('mesh-breakroom', ['零食间','Break room'],
        ['零食间的网格加上材质后，画面有什么变化？','How do materials change the look of the break room?'],
        ['观察桌椅从线框到完整渲染的变化。',
         'Watch the tables and chairs transition from wireframe to a fully rendered scene.'], null, originals[1]),
      tour('mesh-lobby', ['闸机大厅','Lobby'],
        ['机器人从哪一道闸机通过？','Which gate does the robot pass through?'],
        ['先对照大厅的线框和材质，再看另一处大厅里的机器人通行回放。',
         'Compare the lobby mesh and materials, then watch the robot pass through a gate in a second lobby.'])
    ]
  };
  const selection = key => catalog[key]?.[chosen[key]];
  function panelFor(key, fallback) {
    return key !== 'ego' && selection(key) && !(key === mode && interactive) ? 'data-sim-sample' : fallback;
  }
  function syncWorld() {
    if (mode !== 'gs' || !interactive) return;
    frame.contentDocument?.dispatchEvent(new CustomEvent('select-world', {detail:selection(mode).model.id}));
  }
  frame.addEventListener('load', syncWorld);
  pauseWhenHidden(clip, () => clip.pause());
  const rail = $('#scene-rail');
  let pendingPlay = false;

  const egoCaption = $('#ego-caption');
  const egoTime = $('#ego-cue');
  const egoOriginal = $('#ego-original');
  const egoBack = $('#ego-back');
  const egoNext = $('#ego-next');
  let showOriginal = false;

  function currentCue() {
    return selection('ego').cues.findLastIndex(cue => cue.start <= egoFilm.currentTime);
  }
  function updateEgoCue() {
    if (mode !== 'ego') return;
    const cues = selection('ego').cues;
    const i = currentCue();
    const {start, end} = cues[i];
    const active = egoCaption.children[i];
    if (!active || !active.hasAttribute('aria-hidden')) return;
    for (const line of egoCaption.children) {
      if (line === active) line.removeAttribute('aria-hidden');
      else line.setAttribute('aria-hidden', 'true');
    }
    egoTime.textContent = start.toFixed(1) + '–' + end.toFixed(1) + ' s';
    egoBack.disabled = i === 0;
    egoNext.disabled = i === cues.length - 1;
  }
  const egoSummaries = {
    station: ['拍摄者穿过车站通道，放慢脚步踏上扶梯，随后站在梯级上随扶梯上行。',
      'The walker slows down to step onto the escalator, then stands still as it carries them up.'],
    blossoms: ['拍摄者沿樱花小径缓步前行，在木建筑前右转，朝远处的红塔走去。',
      'The walker turns right off the cherry blossom path and heads toward a red pagoda in the distance.'],
    campus: ['拍摄者沿林荫路匀速直行，经过行人，前方的路面逐渐开阔。',
      'The walker keeps a steady pace along a tree-lined path as it opens into a wider paved area.'],
    forest: ['骑行者在林道上微调方向，顺着弯道向左转，出弯后回正车把。',
      'The cyclist makes small steering adjustments, leans into a left turn and straightens the handlebars.'],
    riverside: ['骑行者沿滨水小径匀速骑行，顺着岸线转过缓弯，水面始终在右侧。',
      'The cyclist follows a gentle bend in the waterfront path, keeping the water on the right.'],
    pier: ['骑行者经过栈桥上的小亭，跟着前方的骑行者沿桥直行。',
      'The cyclist passes a pavilion and follows another rider straight along the pier.'],
    night: ['拍摄者穿过主街上的人群，向右转进两排店铺之间的窄巷。',
      'The walker threads through the crowd on the main street and turns right into a narrow shopping alley.']
  };
  function renderEgoCaption(entry) {
    $('#ego-summary').textContent = pair(egoSummaries[entry.id]);
    egoCaption.lang = showOriginal ? 'en' : document.documentElement.lang;
    egoCaption.replaceChildren(...entry.cues.map(({zh, en}) => {
      const line = document.createElement('span');
      line.textContent = showOriginal ? en : text(zh, en);
      line.setAttribute('aria-hidden', 'true');
      return line;
    }));
    egoOriginal.hidden = language === 'en';
    egoOriginal.textContent = showOriginal ? '中文译文' : '英文原文';
    egoBack.hidden = egoNext.hidden = entry.cues.length === 1;
    label('#ego-back', '上一段运动标注', 'Previous motion caption');
    label('#ego-next', '下一段运动标注', 'Next motion caption');
    updateEgoCue();
  }
  egoOriginal.onclick = () => {
    showOriginal = !showOriginal;
    renderEgoCaption(selection('ego'));
  };
  function inspectCue(step) {
    // A short segment may last only a second. Keep it still for reading.
    const next = selection('ego').cues[currentCue() + step];
    if (!next) return;
    egoFilm.pause();
    egoFilm.currentTime = next.start;
    updateEgoCue();
  }
  egoBack.onclick = () => inspectCue(-1);
  egoNext.onclick = () => inspectCue(1);
  for (const event of ['timeupdate', 'seeking', 'loadedmetadata']) {
    egoFilm.addEventListener(event, updateEgoCue);
  }

  const map = $('#intent-map');
  const goals = $('#intent-goals');
  const lines = $('#intent-lines');
  const instructions = $('#intent-instructions');
  const scenes = $('#intent-scenes');
  const syncIntentRail = bindRail(scenes, $('#intent-prev'), $('#intent-next'));
  const intentExamples = [];
  for (let i = 0; i < Math.max(catalog.ego.length, imageIntents.length); i++) {
    if (catalog.ego[i]) intentExamples.push(catalog.ego[i]);
    const image = imageIntents[i];
    if (image) intentExamples.push({...image, poster: base + 'routes/vla-' + image.id + '.png'});
  }
  let intentIndex = 0;
  const selections = new Map();

  function drawRoutes(entry, selectedGoal) {
    function shape(type, attrs) {
      const item = document.createElementNS(lines.namespaceURI, type);
      for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
      lines.append(item);
      return item;
    }
    lines.replaceChildren();
    entry.routes.forEach(({curve, points}, i) => {
      // VLA stores ten independent (x, y) points in [0, 1000] on each axis.
      // Only the illustrative video paths share an origin and cubic controls.
      const xy = points?.map(([x, y]) => [x * .96, y * .54]);
      const path = xy ? shape('polyline', {points: xy.join(' ')})
        : shape('path', {d: 'M' + entry.origin.join(' ') + ' C' + curve.join(' ')});
      const [x, y] = xy ? xy.at(-1) : curve.slice(-2);
      const button = goals.children[i];
      button.style.setProperty('--target-x', x / 960 * 100 + 'cqw');
      button.style.top = y / 540 * 100 + '%';
      if (i === selectedGoal) {
        path.classList.add('selected');
        if (xy) xy.forEach(([cx, cy]) => shape('circle', {cx, cy, r: 6}));
      }
    });
    if (entry.origin) shape('circle', {cx: entry.origin[0], cy: entry.origin[1], r: 10});
  }

  function renderIntents() {
    const entry = intentExamples[intentIndex];
    const selectedGoal = selections.get(entry) ?? entry.featured ?? 0;
    const still = !entry.video;
    const image = map.querySelector('img');
    if (image.getAttribute('src') !== entry.poster) {
      image.src = entry.poster;
      goals.replaceChildren();
      instructions.replaceChildren();
    }
    image.alt = pair(entry.title);
    $('#intent-title').textContent = image.alt;
    label('#intent-scenes', '选择场景', 'Choose a scene');
    label('#intent-prev', '上一组场景', 'Previous scenes');
    label('#intent-next', '下一组场景', 'More scenes');
    thumbnails(scenes, intentExamples.map(item => ({
      title: pair(item.title), src: item.poster.slice(base.length)
    })), intentIndex, i => {
      intentIndex = i;
      renderIntents();
    });
    intentExamples.forEach((item, i) => {
      const button = scenes.children[i];
      button.dataset.kind = item.video ? 'video' : 'image';
      button.setAttribute('aria-label', pair(item.title) + (item.video ? text('，视频', ', video') : text('，图片', ', image')));
    });
    syncIntentRail();
    const select = i => {
      selections.set(entry, i);
      renderIntents();
    };
    label('#intent-goals', '选择目的地', 'Choose a destination');
    label('#intent-instructions', '选择导航指令', 'Choose an instruction');
    optionsFor(goals, entry.routes.map(route => pair(route.goal)), selectedGoal, select);
    entry.routes.forEach(({goal, instruction}, i) => {
      const button = instructions.children[i] || instructions.appendChild(document.createElement('button'));
      button.setAttribute('aria-pressed', i === selectedGoal);
      button.onclick = () => select(i);
      const title = document.createElement('strong');
      title.textContent = pair(goal);
      if (!still) {
        const tag = document.createElement('small');
        tag.textContent = i === 0 ? text('视频走向', 'In the video') : text('候选路线', 'Alternative');
        title.append(tag);
      }
      button.replaceChildren(title, pair(instruction));
    });
    drawRoutes(entry, selectedGoal);
    $('#intent-note').textContent = still
      ? text('点选目标查看标注路线。实际通行能力还需仿真或实地验证。',
        'Select a destination to see its annotated path. Feasibility still needs testing in simulation or in the field.')
      : text('取自视频第 ' + entry.seconds.toFixed(1) + ' 秒。点选目标可对照指令和示意路线。',
        'Frame at ' + entry.seconds.toFixed(1) + ' s. Select a destination to compare illustrative paths and instructions.');
  }
  renderers.push(renderIntents);

  function showSample(entry) {
    const ego = mode === 'ego';
    const film = ego ? egoFilm : clip;
    if (!ego) {
      $('#sim-heading').textContent = pair(entry.heading);
      $('#sim-caption').textContent = pair(entry.caption);
    }
    film.setAttribute('aria-label', pair(entry.title));
    if (film.getAttribute('src') !== entry.video) {
      film.poster = entry.poster;
      film.src = entry.video;
    }
    if (ego) renderEgoCaption(entry);
    if (hasEntered && pendingPlay) {
      pendingPlay = false;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden)
        film.play().catch(() => {});
    }
  }
  function selectScene(index) {
    chosen[mode] = index;
    activate(mode, true);
  }
  const previousScene = $('#scene-prev');
  const nextScene = $('#scene-next');
  previousScene.onclick = () => selectScene(chosen[mode] - 1);
  nextScene.onclick = () => selectScene(chosen[mode] + 1);
  new ResizeObserver(() => revealTile(simStrip, simStrip.children[chosen[mode]])).observe(simStrip);
  function showCollection() {
    const entries = catalog[mode];
    const entry = selection(mode);
    const caption = host.querySelector('.nd-viewer > figure:not([hidden]) > figcaption');
    if (rail.nextElementSibling !== caption) caption.before(rail);
    label('#sim-scenes', '选择场景', 'Select a scene');
    label('#scene-prev', '上一个场景', 'Previous scene');
    label('#scene-next', '下一个场景', 'Next scene');
    previousScene.disabled = chosen[mode] === 0;
    nextScene.disabled = chosen[mode] === entries.length - 1;
    if (simStrip.dataset.group !== mode) {
      simStrip.dataset.group = mode;
      simStrip.replaceChildren(...entries.map((example, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        const preview = new Image();
        preview.src = mode === 'ego' ? example.poster : example.stem + '-2.jpg';
        preview.alt = '';
        const tile = document.createElement('span');
        tile.append(preview);
        b.append(tile, document.createElement('span'));
        b.dataset.kind = 'video';
        b.onclick = () => selectScene(i);
        return b;
      }));
    }
    entries.forEach((example, i) => {
      const b = simStrip.children[i];
      b.lastElementChild.textContent = pair(example.title);
      b.title = pair(example.title);
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-pressed', entry === example);
    });
    revealTile(simStrip, simStrip.children[chosen[mode]]);
    if (!interactive) return showSample(entry);
    $('#gs-heading').textContent = pair(entry.title) + text('里，机器人能从哪里通过？', ' · Where can the robot move?');
    if (!hasEntered) return;
    if (frame.dataset.language !== language) {
      frame.dataset.language = language;
      frame.src = base + 'gs/index.html?lang=' + language + '&scene=' + entry.model.id;
    } else syncWorld();
  }

  function renderAll() {
    renderers.forEach(f => f());
  }
  fromHash();
  if (!host.dataset.mode) activate(mode);
  renderAll();
  new MutationObserver(renderAll).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang']
  });
})();
