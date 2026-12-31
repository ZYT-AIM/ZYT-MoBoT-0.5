(() => {
  'use strict';
  const { turnPixels, door } = motionSamples;
  // Project into the same 16:9 viewBox as the still. Depth controls the marker size.
  const plot = document.getElementById('sample-curve');
  const points = document.querySelector('.sample-points');
  const xy = turnPixels.map(([u, v]) => [u * 320, v * 180]);
  const place = (element, [x, y]) => element.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
  place(document.querySelector('.sample-start'), xy[0]);
  place(document.querySelector('.sample-end'), xy.at(-1));
  plot.setAttribute('points', xy.map(pair => pair.join(',')).join(' '));
  xy.forEach(([x, y], i) => {
    const dot = document.createElementNS(plot.namespaceURI, 'ellipse');
    const depth = turnPixels[i][2];
    const endpoint = i === 0 || i === xy.length - 1;
    const radius = endpoint ? 6.5 : 3.7 / depth;
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
    dot.setAttribute('rx', radius);
    dot.setAttribute('ry', radius * Math.min(1, 1.25 / depth));
    points.append(dot);
  });
  place(document.querySelector('.floor-point'), [door.u * 320, door.v * 180]);
})();
