// A seekable illustration, shared by the architecture diagram and the 3D walkthrough.
// Turns change heading in place. Only committed actions are played.
const discreteDemo = (() => {
  const start = [3, 1.5], goal = [-1.5, -1.5];
  const hz = 3, stepSize = 0.25, turnSize = Math.PI / 12;
  const turnX = goal[0], turnSteps = 6;
  const epsilon = 1e-8;
  const horizon = 4, execute = 2;
  const pose = (x, z, turns) => ({ x, z, turns, yaw: Math.PI - turns * turnSize });

  function predict(observation) {
    // From the corridor, the scripted estimate puts the doorway one step too far
    // away. The next observation at the door corrects the unexecuted forecast.
    const door = turnX - (observation.x > turnX + epsilon ? stepSize : 0);
    const actions = [];
    let from = observation;
    while (actions.length < horizon) {
      const { x, z, turns } = from;
      let kind, to;
      if (!turns && x > door + epsilon) {
        kind = 'forward';
        to = pose(x - stepSize, z, turns);
      } else if (turns < turnSteps) {
        kind = 'right';
        to = pose(x, z, turns + 1);
      } else if (z > goal[1] + epsilon) {
        kind = 'forward';
        to = pose(x, z - stepSize, turns);
        if (Math.abs(to.z - goal[1]) < epsilon) to = pose(...goal, turns);
      } else {
        kind = 'stop';
        to = from;
      }
      actions.push({ kind, from, to });
      if (kind === 'stop') break;
      from = to;
    }
    return actions;
  }

  // Compile the observation boundaries ahead of time so seeking and replay agree.
  const chunks = [];
  let observation = pose(...start, 0);
  for (;;) {
    const predicted = predict(observation);
    const committed = predicted.slice(0, execute);
    chunks.push({ predicted, committed });
    const last = committed.at(-1);
    if (last.kind === 'stop') break;
    observation = last.to;
  }
  // The unexecuted prediction at the doorway differs from the next plan.
  const revision = chunks.findIndex(
    ({ predicted }, i) =>
      predicted[execute] && predicted[execute].kind !== chunks[i + 1].committed[0].kind,
  );
  // Smooth progress across consecutive steps, braking at transitions
  // between translation and rotation. Timings are illustrative.
  function playback() {
    const actions = chunks.flatMap(({ committed }, round) =>
      committed.map((action, slot) => ({ ...action, round, slot })),
    );
    let distance = 0;
    return actions.map(({ kind, from, to, round, slot }, i) => {
      const length = kind === 'forward' ? stepSize : 0;
      const offset = distance;
      distance += length;
      const v0 = Number(actions[i - 1]?.kind === kind);
      const v1 = Number(actions[i + 1]?.kind === kind);
      function sample(u) {
        const f = u * (u * (3 - 2 * u) + (1 - u) * ((1 - u) * v0 - u * v1));
        return {
          x: from.x + (to.x - from.x) * f,
          z: from.z + (to.z - from.z) * f,
          a: from.yaw + (to.yaw - from.yaw) * f,
          s: offset + length * f,
        };
      }
      return { round, slot, label: kind, start: i / hz, duration: 1 / hz, pose: sample, length };
    });
  }
  return { start, goal, chunks, execute, revision, playback, hz };
})();
