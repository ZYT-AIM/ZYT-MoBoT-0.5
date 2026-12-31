'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const text = (zh, en) => (language === 'zh' ? zh : en);
// Mount both players before binding translations and language controls.
const taskLayout = $('#real-world .demo-layout').cloneNode(true);
taskLayout.querySelectorAll('.highlight-guide, #photo-views').forEach((el) => el.remove());
taskLayout.querySelector('video').id = 'task-video';
taskLayout.querySelectorAll('[aria-controls="demo-video"]').forEach((el) => el.setAttribute('aria-controls', 'task-video'));
taskLayout.querySelector('#demo-note-title').removeAttribute('id');
taskLayout.querySelector('.demo-notes-heading').id = 'task-note-title';
taskLayout.querySelector('.demo-notes ol').setAttribute('aria-labelledby', 'task-note-title');
$('#task-detail').append(taskLayout);

const languages = $$('[data-en]');
languages.forEach((el) => (el.dataset.zh = el.textContent));
const params = new URLSearchParams(location.search);
let language = params.get('lang') === 'en' ? 'en' : 'zh';
let data = window.reportSnapshot;
const formatScore = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
}).format;
const groups = ['navigation', 'spatial', 'driving'];
let benchmark = Math.max(0, groups.indexOf(params.get('benchmark')));
function choices(el, labels, selected, handler) {
  el.replaceChildren(
    ...labels.map((name, i) => {
      const b = document.createElement('button');
      b.textContent = name;
      b.setAttribute('aria-pressed', selected === i);
      b.onclick = () => {
        handler(i);
        el.children[i]?.focus({ preventScroll: true });
      };
      return b;
    }),
  );
}
const menu = $('.menu');
const navigation = $('#contents');
const contents = $$('#chapters a');
const topicStarts = contents.map((link) => $(link.hash));
const layout = $('.layout');
const header = $('.masthead');
const compact = matchMedia('(max-width: 899px)');
const isOpen = () => menu.getAttribute('aria-expanded') === 'true';
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open);
  menu.setAttribute(
    'aria-label',
    (open ? text('关闭目录', 'Close contents') : text('目录', 'Contents')) +
      ' · ' +
      menu.querySelector('span').textContent,
  );
}
menu.onclick = () => {
  toggleMenu(!isOpen());
  if (isOpen() && $('#chapters').getBoundingClientRect().bottom > innerHeight) {
    window.scrollBy(0, navigation.getBoundingClientRect().top - header.offsetHeight);
  }
};
document.addEventListener('click', (e) => {
  if (isOpen() && !menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('focusin', (e) => {
  if (isOpen() && !navigation.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isOpen()) {
    toggleMenu(false);
    menu.focus({ preventScroll: true });
  }
});
compact.addEventListener('change', () => toggleMenu(false));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let scrollFrame = 0;
function cancelTopicScroll() {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
}
for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate', 'pagehide']) {
  addEventListener(event, cancelTopicScroll, { passive: true });
}
$$('#chapters, .demo-jump').forEach((el) => el.addEventListener('click', scrollToTopic));
function scrollToTopic(event) {
  const link = event.target.closest('a');
  if (
    !link ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey
  )
    return;
  cancelTopicScroll();
  const heading = $(link.hash);
  if (!heading) return;
  event.preventDefault();
  toggleMenu(false);
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);

  const from = window.scrollY;
  const margin = parseFloat(getComputedStyle(heading).scrollMarginTop);
  const top = from + heading.getBoundingClientRect().top - margin;
  const end = Math.max(0, Math.min(top, document.scrollingElement.scrollHeight - innerHeight));
  const distance = end - from;
  // Bound the duration even when crossing the entire article.
  const duration = Math.min(420, 200 + Math.abs(distance) * 0.06);
  const start = performance.now();
  function step(now) {
    const t = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (now - start) / duration));
    const eased = t * t * (3 - 2 * t);
    window.scrollTo(0, from + distance * eased);
    scrollFrame = t < 1 ? requestAnimationFrame(step) : 0;
    if (t === 1 && distance === 0) markSection();
    if (t === 1 && event.detail === 0) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  scrollFrame = requestAnimationFrame(step);
}
function markSection() {
  const top = header.offsetHeight;
  const cutoff = top + menu.offsetHeight + 44;
  let current = contents[0];
  for (const [index, start] of topicStarts.entries()) {
    if (start.getBoundingClientRect().top > cutoff) break;
    current = contents[index];
  }
  const bounds = layout.getBoundingClientRect();
  if (bounds.bottom <= innerHeight + 1) {
    // Tall screens can show both final chapters at the same scroll position.
    const target = contents.findIndex((link) => link.hash === location.hash);
    const visible = target >= 0 && topicStarts[target].getBoundingClientRect().top >= top + menu.offsetHeight;
    current = visible ? contents[target] : contents.at(-1);
  }
  if (compact.matches) {
    const distance = Math.max(1, bounds.height - innerHeight + top);
    const progress = Math.min(1, Math.max(0, (top - bounds.top) / distance));
    navigation.style.setProperty('--progress', progress.toFixed(5));
  }
  const label = menu.querySelector('span');
  if (
    current.hasAttribute('aria-current') &&
    label.textContent === current.textContent &&
    menu.hasAttribute('aria-label')
  )
    return;
  for (const link of contents) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  label.textContent = current.textContent;
  toggleMenu(isOpen());
  const list = $('#chapters');
  if (!compact.matches && list.scrollHeight > list.clientHeight) {
    const rect = current.getBoundingClientRect();
    const rail = list.getBoundingClientRect();
    if (rect.top < rail.top) list.scrollTop += rect.top - rail.top;
    if (rect.bottom > rail.bottom) list.scrollTop += rect.bottom - rail.bottom;
  }
}
addEventListener('scroll', markSection, { passive: true });
addEventListener('resize', markSection);
addEventListener('hashchange', markSection);
new ResizeObserver(markSection).observe(layout);
// Use the benchmark names from the report, splitting the task and subset for narrow panels.
const benchmarkTitles = {
  'VLN-CE RxR': ['RxR', 'VLN-CE'],
  'VLN-CE R2R': ['R2R', 'VLN-CE'],
  'HM3D-OVON seen': ['OVON seen', 'HM3D'],
  'HM3D-OVON unseen': ['OVON unseen', 'HM3D'],
  'EVT-Bench STT': ['EVT-Bench', 'STT'],
  'EVT-Bench DT': ['EVT-Bench', 'DT'],
  'NuInstruct-reasoningtask': ['NuInstruct', 'reasoningtask'],
  'WaymoQA safety': ['WaymoQA', 'safety'],
  'WaymoQA all': ['WaymoQA', 'all'],
};
function scoreTable({ table, models, scores, retests, retestedModel }) {
  $('#score-title').textContent = text(
    '查看表 ' + table + ' 全部 ' + models.length + ' 个模型得分',
    'View all ' + models.length + ' models in Table ' + table,
  );
  let note;
  if (retests) {
    note = text(
      '最右侧六个模型每步仅使用一个相机视角。* 表示内部复测，粗体表示该项最高成功率，横线表示未报告。',
      'The six rightmost models use one camera view per step. * marks an internal retest. Bold marks the highest success rate in each row. A dash means no result was reported.',
    );
  } else {
    const context = retestedModel
      ? text(retestedModel + ' 采用内部复测结果。', retestedModel + ' was retested internally. ')
      : text('表中模型的参数量均小于 8B。', 'All models have fewer than 8B parameters. ');
    note = context + text(
      '每行最高分加粗，次高分加下划线，横线表示未报告。',
      'Bold marks the highest score in each row and an underline marks the second highest. A dash means no score was reported.',
    );
  }
  $('#score-note').textContent = note;
  const grid = $('#score-table');
  grid.classList.toggle('navigation', !!retests);
  grid.replaceChildren();
  grid.parentElement.scrollLeft = 0;
  const head = grid.createTHead().insertRow();
  const heading = retests ? text('导航成功率（%）', 'Success rate (%)') : text('评测', 'Benchmark');
  for (const name of [heading, ...models]) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = name;
    head.append(cell);
  }
  function addRow(section, label, values) {
    const row = section.insertRow();
    const name = document.createElement('th');
    name.scope = 'row';
    name.textContent = label;
    row.append(name);
    const reported = values.filter((v) => v != null);
    const best = Math.max(...reported);
    const second = Math.max(...reported.filter((v) => v < best));
    for (const [index, value] of values.entries()) {
      const cell = row.insertCell();
      if (!retests && value === second) cell.classList.add('runner-up');
      const target = value === best ? cell.appendChild(document.createElement('strong')) : cell;
      target.textContent = value == null ? '—' : formatScore(value);
      if (retests?.[models[index]]?.includes(label)) {
        const mark = document.createElement('sup');
        mark.textContent = '*';
        mark.title = text('内部复测', 'Internal retest');
        cell.append(mark);
      }
    }
  }
  const body = grid.createTBody();
  for (const [label, ...values] of scores) addRow(body, label, values);
}

function results() {
  choices($('#bench-tabs'), [
    text('移动导航', 'Navigation'),
    text('空间推理', 'Spatial reasoning'),
    text('自动驾驶（AD）', 'Driving (AD)'),
  ], benchmark, (i) => {
    benchmark = i;
    const url = new URL(location.href);
    url.searchParams.set('benchmark', groups[i]);
    if (location.protocol !== 'file:') history.replaceState(null, '', url);
    results();
  });
  const group = data[groups[benchmark]];
  const { rows } = group;
  const nav = benchmark === 0;
  $('#finding').textContent = [
    text(
      'MoBoT-0.5 Flash 在 HM3D-OVON 已见与未见类别、HM3D v2 和 ABot POI 四项评测中排名第一。Lite 在 EVT-Bench 的 STT 和 DT 上分别取得 90.5% 和 81.5% 的成功率，距最高分仅差 0.1 和 0.2 个百分点。',
      'MoBoT-0.5 Flash leads on HM3D-OVON seen and unseen, HM3D v2 and ABot POI. Lite reaches 90.5% on EVT-Bench STT and 81.5% on DT, just 0.1 and 0.2 percentage points behind the top scores.',
    ),
    text(
      '在小于 8B 的模型中，MoBoT-0.5 Lite 在 12 项空间推理评测中有 8 项排名第一，3 项排名第二。它在 RoboBench-MCQ 上得到 58.2 分，领先第二名 4.8 分。',
      'Among models with fewer than 8B parameters, MoBoT-0.5 Lite ranks first on eight of the twelve spatial reasoning benchmarks and second on three. On RoboBench-MCQ, it scores 58.2, a 4.8-point lead.',
    ),
    text(
      'MoBoT-0.5 Lite 在 13 项驾驶评测中有 5 项排名第一。在 WaymoQA 安全题和全量评测中，Lite 分别得到 70.9 分和 71.2 分，比 MiMo-Embodied-7B 高 3.5 分和 1.7 分。',
      'MoBoT-0.5 Lite leads on five of the thirteen driving evaluations. It scores 70.9 on WaymoQA safety questions and 71.2 on the full set, ahead of MiMo-Embodied-7B by 3.5 and 1.7 points, respectively.',
    ),
  ][benchmark];
  const keys = nav
    ? [...group.models.slice(-2), text('专有模型 SOTA', 'Specialist model SOTA'), text('前沿模型 SOTA', 'Frontier model SOTA')]
    : [group.models.at(-1), null, text('最佳基线', 'Best baseline')];
  const indices = nav ? [0, 1, 2, 3] : [0, 2];
  function item(cls, value) {
    const node = document.createElement('div');
    node.className = cls;
    if (value !== undefined) node.textContent = value;
    return node;
  }
  $('.chart-key').classList.toggle('navigation', nav);
  $('.chart-key').replaceChildren(...indices.map((i) => item('k' + i, keys[i])));
  $('#chart-unit').textContent = nav
    ? text('成功率（%）', 'Success rate (%)')
    : text('得分', 'Score');
  const chart = $('#chart');
  chart.className = groups[benchmark];
  chart.replaceChildren();
  // Each pair shares a title and baseline legend, with separate plots for its subsets.
  const pairs = new Map();
  for (const [label, lite, flash, model, score] of rows) {
    const [name, subset] = benchmarkTitles[label] || [label];
    const paired = name === 'EVT-Bench' || name === 'WaymoQA';
    let row = pairs.get(name);
    if (!row) {
      row = item('row');
      row.setAttribute('role', 'listitem');
      const head = item('row-label', name);
      if (paired) {
        pairs.set(name, row);
        row.classList.add('paired');
      } else if (subset) {
        head.append(item('subset', subset));
      }
      row.append(head, item('baseline-labels'));
      chart.append(row);
    }
    const plot = item('bars');
    const ticks = item('ticks');
    ticks.setAttribute('aria-hidden', 'true');
    for (const n of [100, 50, 0]) ticks.append(item('tick', n));
    plot.append(ticks);
    const comparisons = nav
      ? [group.sota[label].small, group.sota[label].frontier]
      : [[model, score]];
    const values = [lite, flash, ...comparisons.map(([, value]) => value)];
    const summary = [label];
    for (const i of indices) {
      const value = values[i];
      if (paired && value == null) continue;
      const bar = item('score-bar k' + i);
      const number = value == null ? '—' : formatScore(value);
      bar.style.height = (value ?? 0) + '%';
      bar.append(item('value', number));
      const winner = i >= 2 && comparisons[i - 2][0];
      const series = winner ? keys[i] + ' · ' + winner : keys[i];
      const reading = value == null ? text('未报告', 'Not reported') : number + (nav ? '%' : '');
      bar.title = series + ' · ' + reading;
      summary.push(series + ' ' + reading);
      plot.append(bar);
    }
    const graphic = item('plot');
    graphic.setAttribute('role', 'img');
    graphic.setAttribute('aria-label', summary.join(', '));
    if (paired) graphic.append(item('subset', subset));
    graphic.append(plot);
    const labels = row.querySelector('.baseline-labels');
    row.insertBefore(graphic, labels);
    if (!labels.childElementCount) {
      comparisons.forEach(([winner], i) => {
        if (winner) labels.append(item('baseline k' + (i + 2), winner));
      });
    }
  }
  scoreTable(group);
}
function plotElement(parent, tag, cls, label) {
  const node = document.createElement(tag);
  node.className = cls;
  if (label !== undefined) node.textContent = label;
  parent.append(node);
  return node;
}

function plotGrid(plot, yTicks, xTicks, y, x, formatX) {
  for (const tick of yTicks) {
    const grid = plotElement(plot, 'div', 'plot-y', tick);
    grid.style.top = y(tick) + '%';
  }
  for (const tick of xTicks) {
    const grid = plotElement(plot, 'div', 'plot-x');
    grid.style.left = x(tick) + '%';
    plotElement(grid, 'span', '', formatX(tick));
  }
}

function plotLine(plot, shape, coordinates) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(svg.namespaceURI, shape);
  line.setAttribute(shape === 'path' ? 'd' : 'points', coordinates);
  line.setAttribute('vector-effect', 'non-scaling-stroke');
  svg.append(line);
  plot.append(svg);
}

let episodeView = 0;
function episodeChart() {
  const { episodes } = data.scaling;
  const study = episodes?.benchmarks?.length === 5 && episodes.illustrativeScale?.[0]?.mean != null
    ? episodes
    : window.reportSnapshot.scaling.episodes;
  const runs = study.illustrativeScale;
  const plot = $('#episode-plot');
  const compare = episodeView === 1;
  choices($('#episode-views'), [
    text('五项平均', 'Five-task mean'),
    text('分项对照', 'Compare benchmarks'),
  ], episodeView, (view) => {
    episodeView = view;
    episodeChart();
  });

  // The supplied fractions are categorical labels, not measured episode counts.
  const ticks = runs.map((_, i) => i);
  const x = (i) => 9 + 82 * i / (runs.length - 1);
  const meanTitle = text('五项任务平均成功率', 'Five-task mean');
  const titles = compare ? [meanTitle, ...study.benchmarks] : [meanTitle];
  plot.replaceChildren();
  plot.classList.toggle('episode-comparison', compare);
  titles.forEach((title, column) => {
    const panel = plotElement(plot, 'div', 'episode-panel');
    if (compare) plotElement(panel, 'strong', 'episode-name', title);
    const graph = plotElement(panel, 'div', 'plot-area');
    const yTicks = column === 0
      ? [50, 55, 60, 65, 70]
      : ['R2R', 'RxR'].includes(title) ? [50, 60, 70, 80] : [40, 50, 60, 70, 80];
    const y = (rate) => 100 * (yTicks.at(-1) - rate) / (yTicks.at(-1) - yTicks[0]);
    const values = runs.map((run) => column ? run.scores[column - 1] : run.mean);
    plotGrid(graph, yTicks, ticks, y, x, (i) => runs[i].label);
    plotLine(graph, 'polyline', values.map((rate, i) => x(i) + ' ' + y(rate)).join(' '));
    const labels = values.map((rate, i) => {
      const point = plotElement(graph, 'span', 'plot-point episode-point');
      point.style.left = x(i) + '%';
      point.style.top = y(rate) + '%';
      const value = formatScore(rate);
      point.classList.toggle('label-below', i === 0 && rate < 50);
      plotElement(point, 'span', 'plot-label', value + (compare ? '' : '%'));
      point.title = runs[i].label + ' · ' + value + '%';
      return point.title;
    });
    graph.setAttribute('role', 'img');
    graph.setAttribute('aria-label', title + ' · ' + labels.join(', '));
  });
}

const [liteName, flashName] = data.navigation.models.slice(-2);
const costLabels = {
  [liteName]: ['lite', 'above', 'Lite'],
  [flashName]: ['flash', 'right-above', 'Flash'],
  'GPT-6 Astra': ['gpt', 'left-above', 'Astra'],
  'GPT-6.1 Sol': ['gpt', 'right-below', 'Sol'],
  'Qwen3.5-122B-A10B': ['qwen', 'left-above', 'Qwen3.5'],
  'Qwen3.8-Flash-Next': ['qwen', 'right-above', 'Qwen3.8'],
  'DeepSeek-V4.1-Flash-1017': ['deepseek', 'right-above', 'DeepSeek'],
};
function priceText(cost, approx = false) {
  const price = cost.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 });
  return (approx ? '≈ ' : '') + '$' + price;
}
function costChart() {
  const { rows, comparisons } = data.frontier;
  const plot = $('#cost-plot');
  const x = (cost) => (100 * Math.log(cost / 0.0007)) / Math.log(0.6 / 0.0007);
  const y = (rate) => (100 * (100 - rate)) / 60;
  plot.replaceChildren();
  plotGrid(plot, [40, 60, 80, 100], [0.001, 0.01, 0.1, 0.5], y, x, (tick) => '$' + tick);
  // A step is only reached at the cost of the corresponding model.
  const steps = rows.map(
    ([, cost, rate], i) => (i ? 'H' : 'M') + x(cost) + (i ? '' : ' 100') + 'V' + y(rate),
  );
  plotLine(plot, 'path', steps.join(' ') + 'H100');
  const labels = [...rows, ...comparisons].map(([name, price, rate, approx]) => {
    const [series, placement, shortName] = costLabels[name];
    const amount = priceText(price, approx),
      success = formatScore(rate) + '%';
    const dot = plotElement(plot, 'span', 'plot-point cost-point series-' + series + ' ' + placement);
    dot.style.left = x(price) + '%';
    dot.style.top = y(rate) + '%';
    const label = plotElement(dot, 'span', 'plot-label');
    plotElement(label, 'span', 'cost-full', name);
    plotElement(label, 'span', 'cost-short', shortName);
    const values = plotElement(label, 'span', 'cost-values', amount);
    plotElement(values, 'span', 'cost-rate', success);
    return name + ' · ' + success + ' · ' + amount + text(' / 回合', ' per episode');
  });
  plot.setAttribute('aria-label', text('成本与成功率', 'Cost and success rate') + ' · ' + labels.join(', '));
  const models = rows.map(([name]) => name);
  $('#best').textContent = text(
    models.join('、') + ' 构成帕累托前沿。',
    new Intl.ListFormat('en').format(models) + ' form the Pareto frontier.',
  );
}
function render() {
  document.documentElement.lang = text('zh-CN', 'en');
  const themeButton = $('#theme-toggle');
  themeButton.title = text('夜间模式', 'Dark mode');
  themeButton.setAttribute('aria-label', themeButton.title);
  languages.forEach((el) => (el.textContent = el.dataset[language]));
  for (const img of $$('img[data-alt-en]')) {
    img.dataset.altZh ??= img.alt;
    img.alt = text(img.dataset.altZh, img.dataset.altEn);
  }
  $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === language));
  for (const heading of $$('article h2, article h3[id], article h4[id][data-en]')) {
    const anchor = document.createElement('a');
    // H2 IDs may be legacy links. Share the section's canonical URL.
    anchor.href = '#' + (heading.matches('h2') ? heading.closest('section').id : heading.id);
    anchor.className = 'anchor';
    anchor.textContent = '#';
    heading.setAttribute('aria-label', heading.textContent);
    anchor.setAttribute('aria-label', text('链接到', 'Link to ') + heading.textContent);
    heading.append(anchor);
  }
  results();
  episodeChart();
  costChart();
  markSection();
}
$$('[data-lang]').forEach(
  (b) =>
    (b.onclick = () => {
      language = b.dataset.lang;
      const u = new URL(location.href);
      u.searchParams.set('lang', language);
      if (location.protocol !== 'file:') history.replaceState(null, '', u);
      render();
    }),
);
render();

// This is a local preview. The form has no named fields or submission endpoint.
const accessPreview = $('#access-preview');
const previewStatus = accessPreview.querySelector('[role=status] span');
accessPreview.oninput = () => { previewStatus.hidden = true; };
accessPreview.onsubmit = (event) => {
  event.preventDefault();
  previewStatus.hidden = false;
};

const copyStatus = $('#copy-status');
let copyTimer;
for (const button of $$('button[data-copy]')) {
  button.onclick = async () => {
    const source = document.getElementById(button.dataset.copy);
    let copied = false;
    try {
      await navigator.clipboard.writeText(source.textContent);
      copied = true;
    } catch {
      // Plain HTTP previews may only support selection-based copying.
      const selection = window.getSelection();
      selection.selectAllChildren(source);
      try { copied = document.execCommand('copy'); } catch { /* Leave the text selected. */ }
      if (copied) selection.removeAllRanges();
    }
    copyStatus.textContent = copied
      ? text('已复制', 'Copied')
      : text('已选中文本，请手动复制', 'Text selected. Copy it manually.');
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copyStatus.textContent = ''; }, 2400);
  };
}
