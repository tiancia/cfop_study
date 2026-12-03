const pllView = (() => {
  const byId = id => document.getElementById(id);
  const positions = ["左后", "后", "右后", "左", "中心", "右", "左前", "前", "右前"];
  const { colorNames } = cubeArt;
  let cycles = [];

  function writeRoutes() {
    const lines = cycles.map(cycle => {
      const line = document.createElement("p");
      const kind = document.createElement("strong");
      const isCorner = cycle[0] % 2 === 0;
      kind.className = isCorner ? "corners" : "edges";
      kind.textContent = isCorner ? "角块" : "棱块";
      const names = cycle.map(index => positions[index]);
      const path = names.length === 2 ? names.join(" ↔ ") : [...names, names[0]].join(" → ");
      line.append(kind, path);
      return line;
    });
    byId("cycle-list").replaceChildren(...lines);
  }

  function drawFrame(state, { step, done, action }) {
    const orientation = `${colorNames[state.U[4]]}顶 · ${colorNames[state.F[4]]}前`;
    const phase = done ? "六面已复原" : step ? `第 ${step} 步` : "起手摆位";
    byId("pll-phase").textContent = phase;
    byId("front-label").textContent = orientation;
    cubeArt.drawCube(byId("physical-cube"), state);
    cubeArt.drawTop(byId("top-diagram"), state, { fullColor: true, cycles: step ? [] : cycles });
    byId("physical-cube").setAttribute("aria-label", `${phase}的立体图，${orientation}。`);
    byId("top-diagram").setAttribute("aria-label", `${action}的俯视图，下边朝前，${orientation}。`);
  }

  const player = createMovePlayer(drawFrame);
  function show(lesson, start) {
    cycles = cubeArt.pllCycles(start);
    writeRoutes();
    player.show(lesson.alg, start, "以侧面中心为准，对照俯视图外围的十二格色条摆好顶层。");
  }

  function drawCard(canvas, start) {
    cubeArt.drawTop(canvas, start, { fullColor: true, cycles: cubeArt.pllCycles(start) });
  }
  return { show, drawCard };
})();
