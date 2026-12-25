(() => {
  'use strict';

  const tau = Math.PI * 2;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const rotateX = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  const rotateY = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
  const rotateZ = ([x, y, z], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
  const mix = (a, b, amount) => a.map((value, index) => Math.round(value + (b[index] - value) * amount));
  const rgb = (color, alpha) => `rgba(${color.join(',')},${alpha})`;
  const channels = hex => hex.match(/\w\w/g).map(value => parseInt(value, 16));

  window.mountOrbit = (canvas, hex, animated) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const colors = channels(hex);
    const light = mix(colors, [255, 255, 255], .64);
    const deep = mix(colors, [7, 25, 17], .78);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const controller = new AbortController();
    const listen = { signal: controller.signal };
    const dust = Array.from({ length: 89 }, (_, index) => {
      const rand = seed => { const n = Math.sin((index + 11) * seed) * 43758.5453; return n - Math.floor(n); };
      return [rand(12.9898), rand(78.233), rand(52.742), rand(89.91)];
    });
    let width = 0;
    let height = 0;
    let request = 0;
    let pitch = -.3;
    let yaw = .5;
    let targetX = 0;
    let targetY = 0;
    let driftX = 0;
    let driftY = 0;
    let lastDrag;
    let dragDistance = 0;
    let burst = -10000;
    const start = performance.now();

    function resize() {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 1.65);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!animated || reduced) draw(performance.now());
    }

    function draw(now) {
      if (!width || !height) return;
      const time = animated && !reduced ? (now - start) / 1000 : 0;
      driftX += (targetX - driftX) * .09;
      driftY += (targetY - driftY) * .09;
      ctx.clearRect(0, 0, width, height);
      const scale = Math.min(height * .315, width * .223);
      const cx = width * .605 + driftX * 9;
      const cy = height * .505 + driftY * 7;
      const project = ([x, y, z]) => {
        const depth = 5.5 / (5.5 - z);
        return [cx + x * scale * depth, cy + y * scale * depth, z];
      };
      const halo = ctx.createRadialGradient(cx, cy, scale * .12, cx, cy, scale * 2.9);
      halo.addColorStop(0, rgb(colors, .23));
      halo.addColorStop(.35, rgb(colors, .105));
      halo.addColorStop(1, rgb(colors, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);
      for (const [x, y, intensity, phase] of dust) {
        ctx.fillStyle = rgb(light, (.12 + intensity * .4) * (.75 + Math.sin(time * .6 + phase * tau) * .23));
        const radius = .38 + intensity * .84;
        ctx.fillRect(x * width + driftX * phase * 5, y * height, radius, radius);
      }

      const ring = (angle, radius, index) => {
        const wave = angle + index * .3;
        const ellipse = [Math.cos(wave) * radius, Math.sin(wave) * radius * .95, Math.sin(angle * 2) * .06];
        return rotateZ(rotateX(ellipse, .95 + index * .13 + driftY * .13), -.31 + index * .36 + driftX * .12);
      };
      const rings = [1.34, 1.67, 1.96];
      function orbits(front) {
        rings.forEach((radius, index) => {
          ctx.lineWidth = index === 1 ? .9 : .65;
          ctx.strokeStyle = rgb(colors, front ? .40 - index * .075 : .19 - index * .035);
          ctx.beginPath();
          let connected = false;
          for (let step = 0; step <= 144; step++) {
            const [x, y, z] = project(ring(step / 144 * tau, radius, index));
            if ((z >= 0) === front) {
              if (connected) ctx.lineTo(x, y);
              else ctx.moveTo(x, y);
              connected = true;
            } else connected = false;
          }
          ctx.stroke();
          const [x, y, z] = project(ring(time * (.42 - index * .09) - .7 + index * 2.05, radius, index));
          if ((z >= 0) === front) {
            ctx.save();
            ctx.shadowBlur = 13;
            ctx.shadowColor = hex;
            ctx.fillStyle = rgb(light, .91);
            ctx.beginPath();
            ctx.arc(x, y, 2.4 - index * .38, 0, tau);
            ctx.fill();
            ctx.restore();
          }
        });
      }
      orbits(false);

      const bands = 30;
      const segments = 52;
      const cloud = [];
      for (let row = 0; row <= bands; row++) {
        const lat = Math.PI * (row / bands - .5);
        const strip = [];
        for (let column = 0; column <= segments; column++) {
          const lon = tau * column / segments;
          const fold = Math.cos(5 * lon + 3.9 * lat + time * .72);
          const ripples = Math.sin(8 * lat - 3 * lon - time * .38);
          const radius = 1 + .095 * fold * Math.cos(lat) ** 2 + .046 * ripples;
          const base = [Math.cos(lat) * Math.cos(lon) * radius, Math.sin(lat) * radius, Math.cos(lat) * Math.sin(lon) * radius];
          strip.push(project(rotateZ(rotateX(rotateY(base, yaw + time * .19 + driftX * .42), pitch + driftY * .26), -.17)));
        }
        cloud.push(strip);
      }
      const faces = [];
      for (let row = 0; row < bands; row++) {
        for (let column = 0; column < segments; column++) {
          const points = [cloud[row][column], cloud[row][column + 1], cloud[row + 1][column + 1], cloud[row + 1][column]];
          const z = points.reduce((sum, point) => sum + point[2], 0) / 4;
          if (z > -.32) faces.push({ points, z, row, column });
        }
      }
      faces.sort((a, b) => a.z - b.z);
      for (const { points, z, row, column } of faces) {
        const grazed = 1 - clamp(z, 0, 1) * .8;
        const side = clamp(.49 - (points[0][0] - cx) / scale * .31 - (points[0][1] - cy) / scale * .3, 0, 1);
        const ribbon = (.5 + .5 * Math.cos((row * .69 + column * .36 - time * .52))) ** 5;
        const intensity = clamp(side * .29 + ribbon * .55 + grazed * .25, 0, 1);
        ctx.beginPath();
        points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.fillStyle = rgb(mix(deep, colors, intensity), .79);
        ctx.fill();
        ctx.lineWidth = .59;
        ctx.strokeStyle = rgb(mix(colors, light, ribbon * .53), .09 + ribbon * .41 + grazed * .14);
        ctx.stroke();
      }
      orbits(true);

      const age = (now - burst) / 1000;
      if (age < 1.2) {
        const expand = clamp(age / 1.2, 0, 1);
        ctx.beginPath();
        ctx.ellipse(cx, cy, scale * (1 + expand * 1.65), scale * (.62 + expand * 1.08), -.31, 0, tau);
        ctx.strokeStyle = rgb(light, (1 - expand) * .68);
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
    }

    function frame(now) {
      if (!document.hidden) draw(now);
      request = requestAnimationFrame(frame);
    }
    canvas.addEventListener('pointerdown', event => {
      lastDrag = [event.clientX, event.clientY];
      dragDistance = 0;
      canvas.setPointerCapture(event.pointerId);
    }, listen);
    canvas.addEventListener('pointermove', event => {
      const box = canvas.getBoundingClientRect();
      targetX = (event.clientX - box.left) / box.width - .5;
      targetY = (event.clientY - box.top) / box.height - .5;
      if (lastDrag) {
        const x = event.clientX - lastDrag[0];
        const y = event.clientY - lastDrag[1];
        yaw += x * .011;
        pitch += y * .009;
        dragDistance += Math.abs(x) + Math.abs(y);
        lastDrag = [event.clientX, event.clientY];
      }
      if (!animated || reduced) draw(performance.now());
    }, listen);
    canvas.addEventListener('pointerup', () => {
      if (dragDistance < 5 && animated && !reduced) burst = performance.now();
      lastDrag = undefined;
    }, listen);
    canvas.addEventListener('pointercancel', () => { lastDrag = undefined; }, listen);
    canvas.addEventListener('pointerleave', () => { targetX = targetY = 0; }, listen);
    canvas.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') yaw -= .2;
      if (event.key === 'ArrowRight') yaw += .2;
      if (event.key === 'ArrowUp') pitch -= .2;
      if (event.key === 'ArrowDown') pitch += .2;
      if (animated && !reduced) burst = performance.now();
      else draw(performance.now());
    }, listen);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    if (animated && !reduced) request = requestAnimationFrame(frame);
    return () => {
      observer.disconnect();
      controller.abort();
      cancelAnimationFrame(request);
    };
  };
})();
