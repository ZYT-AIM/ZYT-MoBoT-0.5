// Scripted task walkthrough. Both direct control and delegation use the same robot.
function createArchitecture(figure, seek) {
  'use strict';
  const get = (s) => figure.querySelector('.flow-' + s);
  const overview = get('overview');
  const general = get('general');
  const generalToggle = get('general-toggle');
  generalToggle.onclick = () => {
    general.hidden = !general.hidden;
    get('exchange').hidden = general.hidden;
    generalToggle.setAttribute('aria-checked', !general.hidden);
    connect();
  };
  const tools = [...get('tools').children],
    sizes = [...get('model').children],
    steps = [...get('steps').children];
  const roundButton = get('round');
  const tr = (zh, en) => (document.documentElement.lang === 'en' ? en : zh);
  const wires = get('wires'), links = new Map();
  const nodes = ['physical', 'general', 'agent', 'planner', 'digital'];
  let tool = -1, size = 0, mode = 0, round = 0, stage = 0, phase = 0;
  let timeline, lastDirect = 1;
  const controls = [...get('interfaces').querySelectorAll('button')];
  const locationLabel = get('location');

  function svg(tag, attrs) {
    const el = document.createElementNS(wires.namespaceURI, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    wires.append(el);
    return el;
  }
  // Draw links in CSS pixels, including after language changes and narrow-grid reflow.
  function connect() {
    const box = overview.getBoundingClientRect();
    if (!box.width) return show();
    function bounds(name) {
      const b = get(name).getBoundingClientRect();
      const x = b.x - box.x,
        y = b.y - box.y;
      return { x, y, r: x + b.width, b: y + b.height, c: x + b.width / 2, m: y + b.height / 2 };
    }
    const w = bounds('physical'),
      m = bounds('agent'),
      d = bounds('digital'),
      s = bounds('planner'),
      q = bounds('request');
    // The request, observations and tool exchanges all follow the active entry point.
    const entry = general.hidden ? m : bounds('general');
    const paths = {
      request: `M${entry.c} ${q.b + 3} V${entry.y - 3}`,
      trajectory: `M${m.c} ${m.b + 2} V${s.y - 3}`,
    };
    if (!general.hidden) {
      paths.plan = `M${entry.c - 15} ${entry.b + 2} V${m.y - 3}`;
      paths.report = `M${entry.c + 15} ${m.y - 2} V${entry.b + 3}`;
    }
    if (entry.y > w.b) {
      // Keep the request and observation clear of the stacked tool panel.
      const lane = w.r + w.x / 2;
      paths.request = `M${w.c} ${q.b + 2} v6 H${lane} V${entry.m} H${entry.r + 3}`;
      paths.observe = `M${w.r} ${w.m} H${w.r + w.x / 4} V${entry.y - 12} H${entry.r - 15} V${entry.y - 3}`;
      paths.query = `M${entry.c - 10} ${entry.y - 2} V${d.b + 3}`;
      paths.result = `M${entry.c + 10} ${d.b + 2} V${entry.y - 3}`;
      paths.execute = `M${s.x} ${s.m} H${w.x / 2} V${w.m} H${w.x - 3}`;
    } else {
      paths.observe = `M${w.r + 1} ${entry.m} H${entry.x - 3}`;
      paths.query = `M${entry.r} ${entry.m - 9} H${d.x - 3}`;
      paths.result = `M${d.x} ${entry.m + 9} H${entry.r + 3}`;
      if (!general.hidden) {
        paths.vision = `M${w.r + 1} ${m.m} H${m.x - 3}`;
        paths.memory = `M${d.x} ${m.m} H${m.r + 3}`;
      }
      paths.execute = `M${s.x} ${s.m} H${w.c + 14} q-14 0 -14 -14 V${w.b + 3}`;
    }
    for (const [key, link] of links) {
      if (!(key in paths)) {
        link.line.remove();
        link.dot.remove();
        links.delete(key);
      }
    }
    for (const [key, d] of Object.entries(paths)) {
      if (!links.has(key))
        links.set(key, {
          line: svg('path', { class: 'flow-wire', 'marker-end': 'url(#wire-tip)' }),
          dot: svg('circle', { r: 3.3 }),
        });
      const link = links.get(key);
      link.line.setAttribute('d', d);
      link.length = link.line.getTotalLength();
    }
    show();
  }

  function action() {
    const operator = mode >= 3 ? 'Flash + Lite' : size ? 'Lite' : 'Flash';
    const plans = [
      [
        tr('沿走廊前进，在第二扇门前原地右转。', 'Advance and turn right in place at door 02.'),
        tr('根据新画面继续预测动作，直至停止。', 'Use the new view to predict actions up to STOP.'),
      ],
      [
        tr('用连续轨迹描述接近入口时的转弯。', 'Plan a continuous turn toward door 02.'),
        tr('把下一段轨迹的终点设在桌前。', 'End the next trajectory in front of the table.'),
      ],
      [
        tr('选择门外的地面点，用同帧深度恢复三维位置。', 'Lift the floor pixel to a 3D goal using depth from this frame.'),
        tr('把室内地面点设为下一个目标。', 'Set a floor point inside as the next goal.'),
      ],
      [
        tr('附上门框的位置，让 Lite 接近指定入口。', 'Pass a box so Lite can identify the intended door.'),
        tr('Lite 根据最新观测对齐入口，规划入室路径。', 'Lite uses the new view to plan a route through the opening.'),
      ],
      [
        tr('委派 Lite 找到第二扇门，在门外停下。', 'Ask Lite to stop outside door 02.'),
        tr('委派 Lite 入室，在会议桌前停车。', 'Ask Lite to enter and stop at the table.'),
      ],
    ];
    return operator + ' · ' + plans[mode][round];
  }

  function describe() {
    if (mode === 0 && stage === 3)
      return round
        ? tr('每执行两个动作就重新规划，直到在桌前停下。',
            'Replan after every two actions until the robot stops at the table.')
        : tr('两步后更新观测。到达第二扇门时，下一块从右转开始。',
            'Observe after two actions. At door 02, the next chunk starts with a right turn.');
    const first = [
      tr(
        '视觉工具识别出走廊右侧的两扇门，记录它们的先后顺序。',
        'Vision tools locate two doors on the right and record their order.',
      ),
      general.hidden
        ? tr('移动智能体根据门牌顺序，确定右侧第二扇门是 02 室的入口。',
             'The mobility agent identifies room 02 as the second door on the right.')
        : tr('通用智能体把任务拆成两步，先让机器人找到右侧第二扇门。',
             'The general agent splits the task into two steps. First, locate the second door on the right.'),
      action(),
      tr(
        '执行端根据激光雷达观测检查前方路径，在第二扇门外右转。',
        'The controller checks the route against LiDAR data and turns right at door 02.',
      ),
      general.hidden
        ? tr('机器人已到达 02 室门口。门外看不清室内，还需要进入房间。',
             'The robot has reached door 02. It needs to go inside for a better view.')
        : tr('通用智能体收到门口的画面，判断还需要入室核验。',
             'The general agent checks the view from the doorway and requests a closer look inside.'),
    ];
    const second = [
      tr(
        '用新观测更新地图，确认门口没有障碍物。',
        'Update the map and check that the doorway is clear.',
      ),
      general.hidden
        ? tr('移动智能体根据门框位置和室内视野，选定能看清桌面的位置。',
             'The mobility agent picks a spot inside with a clear view of the tabletop.')
        : tr('通用智能体下发第二步指令，进入 02 室并确认是否有会议桌。',
             'The general agent issues the second instruction. Enter room 02 and check for a meeting table.'),
      action(),
      tr(
        '控制器跟踪规划轨迹，穿过门槛并回传新的室内视角。',
        'Follow the path across the threshold and return a new view.',
      ),
      general.hidden
        ? tr('机器人已进入 02 室，视觉工具确认前方有会议桌。',
             'The robot is inside room 02. The vision tool confirms a meeting table ahead.')
        : tr('通用智能体核对入室后的画面和视觉工具的结果，确认 02 室有会议桌。',
             'The general agent checks the image and vision result to confirm a meeting table in room 02.'),
    ];
    return (round ? second : first)[stage];
  }

  function draw() {
    steps[stage].style.setProperty('--elapsed', phase.toFixed(3));
    for (const link of links.values()) {
      if (!link.active) continue;
      const point = link.line.getPointAtLength(phase * link.length);
      link.dot.setAttribute('cx', point.x);
      link.dot.setAttribute('cy', point.y);
    }
  }

  function updateRecord() {
    // The first leg ends at the threshold. Only the second can satisfy the request.
    const statuses = [
      general.hidden || round || stage >= 1 ? tr('已受理', 'Accepted') : tr('待调度', 'Pending'),
      stage === 4 ? tr('本段结束', 'Leg complete') :
        stage === 3 ? tr('执行中', 'Moving') :
        stage === 2 ? tr('规划中', 'Planning') : tr('待执行', 'Queued'),
      stage !== 4 ? tr('待核验', 'Unverified') :
        round ? tr('已确认', 'Verified') : tr('需要入室', 'Entry needed'),
    ];
    get('record').querySelectorAll('strong').forEach((node, i) => node.textContent = statuses[i]);
  }

  // The messages illustrate possible tool exchanges, not calls to a remote service.
  const follow = get('auto');
  function selectedTool() {
    if (tool >= 0) return tool;
    return (round ? [3, 1, 2, 2, 3] : [3, 0, 1, 2, 3])[stage];
  }
  function showExchange() {
    const selected = selectedTool();
    follow.setAttribute('aria-pressed', tool < 0);
    tools.forEach((el, i) => {
      el.classList.toggle('lit', selected === i);
      el.setAttribute('aria-pressed', tool === i);
      el.setAttribute('aria-current', selected === i);
    });
    const done = round && stage === 4;
    const requester = general.hidden ? tr('移动智能体', 'Mobility agent') : tr('通用智能体', 'General agent');
    const exchanges = [
      [
        requester, tr('楼层指南', 'Floor guide'),
        round ? tr('会议区的房间如何编号？', 'How are meeting rooms numbered?')
              : tr('查询楼层指南中的会议区入口。', 'Find the meeting wing in the floor guide.'),
        round ? tr('从走廊入口起，右侧依次为 01、02。', 'On the right, room 01 precedes 02.')
              : tr('会议区在走廊右侧，沿途有两个入口。', 'Two entrances on the right.'),
      ],
      [
        requester, tr('房间清单', 'Directory'),
        round ? tr('查询 02 室的会议设施。', 'Look up the furniture in room 02.')
              : tr('核对右侧第二扇门的房间用途。', 'Check the room behind the second door.'),
        round ? tr('清单列有会议桌，需现场确认。', 'A table is listed. Verify it on site.')
              : tr('02 室登记为会议室。', 'Room 02 is listed as a meeting room.'),
      ],
      [
        tr('移动智能体', 'Mobility agent'), tr('局部地图', 'Local map'),
        round ? tr('根据当前位姿，查找室内停靠点。', 'Find a stopping point by the table.')
              : tr('按门牌 02 查询已记录的入口位置。', 'Recall the entrance marked 02.'),
        round ? tr('桌前停靠点', 'Table stop') + '  (−1.50, −1.50) m'
              : tr('门框中心', 'Door center') + '  (−1.50, 0.05) m',
      ],
      [
        tr('相机观测', 'Camera view'), tr('视觉工具', 'Vision'),
        round ? tr('核验室内画面中的会议桌。', 'Check the room view for a table.')
              : tr('按顺序识别右侧的门牌。', 'Read the door signs on the right.'),
        done ? tr('已入室，确认前方有会议桌。', 'Inside 02. Table confirmed.')
          : round ? tr('门内可见桌面，靠近后再次核验。', 'Table in view. Move closer.')
          : stage === 4 ? tr('已对准 02 室入口，仍在门外。', 'Facing door 02, still outside.')
          : tr('先经过 01，目标是下一扇门 02。', 'Pass door 01. The next door is 02.'),
      ],
    ];
    const [source, target, input, output] = exchanges[selected];
    get('source').textContent = source;
    get('target').textContent = target;
    get('input').textContent = input;
    get('output').textContent = output;
  }

  function telemetry(p) {
    const yaw = Math.round(p.a * 180 / Math.PI);
    const pose = '(' + p.x.toFixed(2) + ', ' + p.z.toFixed(2) + ') m · ' + yaw + '°';
    if (locationLabel.textContent !== pose) locationLabel.textContent = pose;
  }

  function show() {
    updateRecord();
    showExchange();
    const lead = general.hidden ? 'agent' : 'general';
    steps[1].textContent = general.hidden ? tr('定位', 'Locate') : tr('调度', 'Dispatch');
    const active = [
      ['physical', 'digital'], [lead, 'digital'], ['agent', 'digital'],
      ['planner', 'physical'], [lead, 'physical', 'digital'],
    ][stage];
    const routes = [
      ['observe', 'vision'], ['request', 'plan'], ['plan', general.hidden ? 'observe' : 'vision'],
      ['trajectory', 'execute'], ['observe', 'report'],
    ][stage];
    if (selectedTool() === 2 && links.has('memory')) routes.push('memory');
    else routes.push('query', 'result');
    nodes.forEach((name) => get(name).classList.toggle('lit', active.includes(name)));
    for (const [key, link] of links) {
      link.active = routes.includes(key) && !(key === 'request' && round);
      link.line.classList.toggle('lit', link.active);
      link.dot.style.display = link.active ? '' : 'none';
    }
    steps.forEach((el, i) => el.setAttribute('aria-pressed', stage === i));

    roundButton.textContent = tr('第 ' + (round + 1) + ' 轮', 'Round ' + (round + 1));
    roundButton.setAttribute('aria-label', roundButton.textContent + tr('，切换轮次', ', switch round'));
    get('status').textContent = describe();
    draw();
  }
  // The approach and entry each illustrate one decision cycle. Their highlights
  // follow the motion clock, so observing and replanning never stop the robot.
  function configure(index, door, arrival, end) {
    mode = index;
    if (mode < 3) lastDirect = mode;
    markModels();
    get('signal').textContent = [
      tr('动作', 'Actions'), tr('轨迹', 'Path'), tr('目标点', 'Goal'),
      tr('带框委派', 'Box + task'), tr('子任务委派', 'Subtask'),
    ][mode];
    function cycle(start, stop, verify) {
      const span = stop - start;
      return [start, start + span * 0.15, start + span * 0.3, start + span * 0.5, verify];
    }
    timeline = [...cycle(0, door, door - 0.12), ...cycle(door, arrival, arrival), end];
    connect();
  }
  function update(time, playing) {
    overview.classList.toggle('running', playing);
    const index = Math.min(timeline.length - 2, timeline.findLastIndex((t) => t <= time));
    const nextRound = Math.floor(index / steps.length);
    const nextStage = index % steps.length;
    phase = (time - timeline[index]) / (timeline[index + 1] - timeline[index]);
    if (round !== nextRound || stage !== nextStage) {
      stage = nextStage;
      round = nextRound;
      show();
    } else draw();
  }
  function inspect(r, i) {
    seek(timeline[r * steps.length + i]);
    show();
  }
  steps.forEach((el, i) => (el.onclick = () => inspect(round, i)));
  function markModels() {
    sizes.forEach((el, i) => el.setAttribute('aria-pressed', mode >= 3 || size === i));
  }
  sizes.forEach((el, i) => {
    el.onclick = () => {
      size = i;
      // From joint operation, restore the last direct interface for either peer.
      if (mode >= 3) controls.find(button => Number(button.value) === lastDirect).click();
      else markModels();
      inspect(round, 2);
    };
  });
  function selectTool(i) {
    tool = tool === i ? -1 : i;
    show();
  }
  tools.forEach((button, i) => button.onclick = () => selectTool(i));
  follow.onclick = () => selectTool(selectedTool());
  roundButton.onclick = () => inspect(1 - round, stage);
  new ResizeObserver(connect).observe(overview);
  return { configure, update, telemetry };
}
