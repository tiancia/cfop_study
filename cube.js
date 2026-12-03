// Sticker centres sit on a 3D grid. The coordinate ±2 identifies the face;
// the remaining two coordinates (-1, 0, 1) identify its row and column.
const cubeArt = (() => {
  const faces = {
    U: (r, c) => [c - 1, 2, r - 1],
    D: (r, c) => [c - 1, -2, 1 - r],
    F: (r, c) => [c - 1, 1 - r, 2],
    B: (r, c) => [1 - c, 1 - r, -2],
    R: (r, c) => [2, 1 - r, 1 - c],
    L: (r, c) => [-2, 1 - r, c - 1],
  };
  const slots = Object.entries(faces).flatMap(([face, position]) =>
    Array.from({ length: 9 }, (_, i) => ({ face, index: i, point: position(Math.floor(i / 3), i % 3) }))
  );
  const slotAt = new Map(slots.map(slot => [slot.point.join(), slot]));
  const pieces = new Map();
  for (const slot of slots) {
    const position = slot.point.map(Math.sign).join();
    if (!pieces.has(position)) pieces.set(position, []);
    pieces.get(position).push(slot);
  }
  const solved = Object.fromEntries(Object.keys(faces).map(face => [face, Array(9).fill(face)]));
  const outer = distance => distance > 0;
  const wide = distance => distance >= 0;
  const middle = distance => distance === 0;
  const whole = () => true;
  // Rotation axis, outward direction, and which layers move along that axis.
  const layers = {
    R: [0, 1, outer], L: [0, -1, outer], r: [0, 1, wide], l: [0, -1, wide],
    U: [1, 1, outer], D: [1, -1, outer], u: [1, 1, wide], d: [1, -1, wide],
    F: [2, 1, outer], B: [2, -1, outer], f: [2, 1, wide], b: [2, -1, wide],
    M: [0, -1, middle], E: [1, -1, middle],
    x: [0, 1, whole], y: [1, 1, whole], z: [2, 1, whole],
  };

  function turn([x, y, z], axis, sign) {
    if (axis === 0) return [x, -sign * z, sign * y];
    if (axis === 1) return [sign * z, y, -sign * x];
    return [-sign * y, sign * x, z];
  }

  function parseMoves(algorithm, { keepNotation = false } = {}) {
    const notation = keepNotation ? algorithm : algorithm.replaceAll("M下", "M").replaceAll("M上", "M'");
    const expanded = notation.replace(/\(([^()]+)\)2/g, "$1 $1").replace(/[()\s]/g, "");
    const moves = expanded.match(/M[上下]|[RLUDFBrludfbMExyz]2?'?/g) || [];
    if (moves.join("") !== expanded) throw new Error("无法识别公式中的转动记号：" + algorithm);
    return moves;
  }

  function afterMove(state, move, undo = false) {
    const [axis, side, includesLayer] = layers[move[0]];
    const sign = (move.endsWith("'") ? side : -side) * (undo ? -1 : 1);
    const result = Object.fromEntries(Object.keys(faces).map(face => [face, Array(9)]));
    for (const { face, index, point } of slots) {
      let target = point;
      if (includesLayer(point[axis] * side)) {
        target = turn(target, axis, sign);
        if (move.includes("2")) target = turn(target, axis, sign);
      }
      const dest = slotAt.get(target.join());
      result[dest.face][dest.index] = state[face][index];
    }
    return result;
  }

  function before(algorithm) {
    const start = parseMoves(algorithm).reduceRight((state, move) => afterMove(state, move, true), solved);
    // Even when an algorithm regrips, the starting centres must be yellow up and green front.
    const entries = Object.entries(start);
    const startFaces = Object.fromEntries(entries.map(([face, colors]) => [colors[4], face]));
    return Object.fromEntries(entries.map(([face, colors]) => [face, colors.map(color => startFaces[color])]));
  }

  // Locate the two physical pieces by their colours, including stickers on hidden faces.
  function focusPair(state) {
    const diagram = Object.fromEntries(Object.keys(faces).map(face => [face, Array(9).fill("neutral")]));
    let corner, edge;
    for (const piece of pieces.values()) {
      if (piece.length === 1) {
        const { face, index } = piece[0];
        diagram[face][index] = state[face][index];
        continue;
      }
      const colors = piece.map(({ face, index }) => state[face][index]).sort().join("");
      if (colors !== "DFR" && colors !== "FR") continue;
      const directions = {};
      for (const { face, index } of piece) {
        const color = state[face][index];
        diagram[face][index] = color;
        directions[color] = face;
      }
      if (colors === "DFR") corner = directions;
      else edge = directions;
    }
    return { diagram, corner, edge };
  }

  const topPieces = slots.filter(slot => slot.face === "U")
    .map(slot => pieces.get(slot.point.map(Math.sign).join()));
  const pieceKey = (piece, state) => piece.map(({ face, index }) => state[face][index]).sort().join("");
  const topHomes = new Map(topPieces.map((piece, index) => [pieceKey(piece, solved), index]));

  // Each arrow takes the piece at this starting position to its solved position.
  function pllCycles(start) {
    const destination = topPieces.map(piece => topHomes.get(pieceKey(piece, start)));
    const visited = new Set();
    const cycles = [];
    for (let from = 0; from < destination.length; from++) {
      if (visited.has(from)) continue;
      const cycle = [];
      for (let at = from; !visited.has(at); at = destination[at]) {
        cycle.push(at);
        visited.add(at);
      }
      if (cycle.length > 1) cycles.push(cycle);
    }
    return cycles;
  }

  function topRows(state) {
    return {
      top: state.U,
      back: state.B.slice(0, 3).reverse(),
      front: state.F.slice(0, 3),
      left: state.L.slice(0, 3),
      right: state.R.slice(0, 3).reverse(),
    };
  }

  function topPattern(state) {
    return Object.fromEntries(Object.entries(topRows(state))
      .map(([side, colors]) => [side, colors.map(color => color === "U")]));
  }

  function context(canvas, width, height, scale = 3) {
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    return ctx;
  }

  function fillRoundRect(ctx, x, y, w, h, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }

  function drawArrow(ctx, from, to, twoWay, color) {
    const dx = to[0] - from[0], dy = to[1] - from[1];
    const end = Math.hypot(dx, dy) - 4;
    ctx.save();
    ctx.translate(...from);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(twoWay ? 6 : 4, 0);
    ctx.lineTo(end - 2, 0);
    ctx.stroke();
    function head(x, direction) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - direction * 8, -4.2);
      ctx.lineTo(x - direction * 8, 4.2);
      ctx.closePath();
      ctx.fill();
    }
    head(end, 1);
    if (twoWay) head(4, -1);
    ctx.restore();
  }

  function drawTop(canvas, state, { fullColor = false, cycles = [] } = {}) {
    const ctx = context(canvas, 136, 136);
    const rows = topRows(state);
    const plastic = "#273c42";
    const center = i => [36 + (i % 3) * 32, 36 + Math.floor(i / 3) * 32];
    fillRoundRect(ctx, 18, 18, 100, 100, 5, plastic);
    rows.top.forEach((color, i) => {
      const [x, y] = center(i);
      fillRoundRect(ctx, x - 15, y - 15, 30, 30, 2.5, fullColor || color === "U" ? palette[color] : "#a6b6bc");
    });
    function bar(x, y, w, h, color) {
      if (!fullColor && color !== "U") return;
      fillRoundRect(ctx, x, y, w, h, 2.2, plastic);
      fillRoundRect(ctx, x + 1.3, y + 1.3, w - 2.6, h - 2.6, 1.2, palette[color]);
    }
    for (let i = 0; i < 3; i++) {
      const start = 22 + i * 32;
      bar(start, 6, 28, 8, rows.back[i]);
      bar(start, 122, 28, 8, rows.front[i]);
      bar(6, start, 8, 28, rows.left[i]);
      bar(122, start, 8, 28, rows.right[i]);
    }
    for (const cycle of cycles) {
      const color = cycle[0] % 2 === 0 ? "#66366e" : "#145e54";
      const twoWay = cycle.length === 2;
      const arrows = twoWay ? 1 : cycle.length;
      for (let i = 0; i < arrows; i++) {
        drawArrow(ctx, center(cycle[i]), center(cycle[(i + 1) % cycle.length]), twoWay, color);
      }
    }
  }

  // A fixed view from above the green front and orange right faces.
  const surfaces = {
    F: (r, c) => [c - 1.5, 1.5 - r, 1.5],
    R: (r, c) => [1.5, 1.5 - r, 1.5 - c],
    U: (r, c) => [c - 1.5, 1.5, r - 1.5],
  };
  const palette = {
    U: "#ffda43", D: "#fafbf7", F: "#42bb91",
    B: "#518fce", R: "#ff9352", L: "#e96166",
    neutral: "#c8d3d1",
  };
  const colorNames = { U: "黄", D: "白", F: "绿", B: "蓝", R: "橙", L: "红" };

  // The even indices around a face centre are corners, the odd indices are edges.
  function markPiece(ctx, x, y, index, radius) {
    ctx.beginPath();
    if (index % 2 === 0) {
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
    } else {
      ctx.moveTo(x, y - radius * 1.3);
      ctx.lineTo(x + radius * 1.3, y);
      ctx.lineTo(x, y + radius * 1.3);
      ctx.lineTo(x - radius * 1.3, y);
      ctx.closePath();
    }
    ctx.fillStyle = "#244640";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, .85)";
    ctx.lineWidth = radius * .33;
    ctx.stroke();
  }

  function drawNet(canvas, state) {
    const ctx = context(canvas, 180, 134);
    const positions = { U: [1, 0], L: [0, 1], F: [1, 1], R: [2, 1], B: [3, 1], D: [1, 2] };
    for (const [face, [col, row]] of Object.entries(positions)) {
      const x = 2 + col * 45, y = 2 + row * 45;
      fillRoundRect(ctx, x, y, 41, 41, 2, "#354b49");
      state[face].forEach((color, i) => {
        const left = x + 1.5 + (i % 3) * 13, top = y + 1.5 + Math.floor(i / 3) * 13;
        fillRoundRect(ctx, left, top, 12, 12, 1, palette[color]);
        if (i !== 4 && color !== "neutral") markPiece(ctx, left + 6, top + 6, i, 2);
      });
      ctx.fillStyle = "#182e2c";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(face, x + 20.5, y + 21);
    }
  }

  function project([x, y, z]) {
    return [136 + 44 * x - 34 * z, 119 + 15 * x - 38 * y + 21 * z];
  }

  function roundedQuad(ctx, points, radius) {
    function near(from, to) {
      return [from[0] + (to[0] - from[0]) * radius, from[1] + (to[1] - from[1]) * radius];
    }
    ctx.beginPath();
    ctx.moveTo(...near(points[0], points[3]));
    for (let i = 0; i < 4; i++) {
      const here = points[i];
      const next = points[(i + 1) % 4];
      ctx.quadraticCurveTo(...here, ...near(here, next));
      ctx.lineTo(...near(next, here));
    }
    ctx.closePath();
  }

  function drawCube(canvas, state, shadow = true, { scale = 3, markPair = false } = {}) {
    const ctx = context(canvas, 272, 248, scale);
    if (shadow) {
      ctx.save();
      ctx.translate(137, 233);
      ctx.scale(1, 0.11);
      const shade = ctx.createRadialGradient(0, 0, 1, 0, 0, 100);
      shade.addColorStop(0, "rgba(30, 66, 65, .23)");
      shade.addColorStop(1, "rgba(30, 66, 65, 0)");
      ctx.fillStyle = shade;
      ctx.fillRect(-102, -102, 204, 204);
      ctx.restore();
    }
    for (const [face, pointAt] of Object.entries(surfaces)) {
      function square(row, col, size, inset = 0) {
        const top = row + inset;
        const left = col + inset;
        const bottom = row + size - inset;
        const right = col + size - inset;
        return [[top, left], [top, right], [bottom, right], [bottom, left]]
          .map(([r, c]) => project(pointAt(r, c)));
      }
      roundedQuad(ctx, square(0, 0, 3), 0.025);
      ctx.fillStyle = "#24383b";
      ctx.strokeStyle = "#24383b";
      ctx.lineWidth = 3.2;
      ctx.lineJoin = "round";
      ctx.fill();
      ctx.stroke();
      state[face].forEach((color, i) => {
        roundedQuad(ctx, square(Math.floor(i / 3), i % 3, 1, 0.042), 0.105);
        ctx.fillStyle = palette[color];
        ctx.fill();
        if (face === "R") {
          ctx.fillStyle = "rgba(47, 42, 37, .11)";
          ctx.fill();
        }
        if (face === "U") {
          ctx.strokeStyle = "rgba(255, 255, 255, .45)";
          ctx.lineWidth = 0.65;
          ctx.stroke();
        }
        if (markPair && i !== 4 && color !== "neutral") {
          const [x, y] = project(pointAt(Math.floor(i / 3) + .5, i % 3 + .5));
          markPiece(ctx, x, y, i, 3.8);
        }
      });
    }
  }

  return { before, parseMoves, afterMove, focusPair, pllCycles, topPattern, drawTop, drawCube, drawNet, colorNames };
})();
