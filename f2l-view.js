const f2lView = (() => {
  const byId = id => document.getElementById(id);
  const directions = { U: "上", D: "下", F: "前", B: "后", R: "右", L: "左" };
  const { colorNames } = cubeArt;

  function locationOf(piece) {
    const sides = Object.values(piece);
    const layer = sides.includes("U") ? "顶层" : sides.includes("D") ? "底层" : "中层";
    const position = ["L", "R", "F", "B"].filter(face => sides.includes(face)).map(face => directions[face]).join("");
    return layer + position + (sides.length === 3 ? "角" : "棱");
  }

  function describe({ corner, edge }) {
    return `白绿橙角在${locationOf(corner)}，白贴朝${directions[corner.D]}。绿橙棱在${locationOf(edge)}，绿贴朝${directions[edge.F]}。`;
  }

  function drawFrame(state, { done, action }) {
    const pair = cubeArt.focusPair(state);
    const orientation = `${colorNames[state.F[4]]}心朝前，${colorNames[state.R[4]]}心朝右`;
    const description = `${orientation}。${describe(pair)}`;
    const paired = pair.corner.F === pair.edge.F && pair.corner.R === pair.edge.R;
    byId("pair-status").textContent = done ? "角棱已入槽" : paired ? "角棱已配对" : "目标角棱";
    cubeArt.drawCube(byId("physical-cube"), pair.diagram, true, { markPair: true });
    cubeArt.drawNet(byId("pair-net"), pair.diagram);
    byId("physical-cube").setAttribute("aria-label", `${action}的立体图。${description}`);
    byId("pair-net").setAttribute("aria-label", `${action}的六面展开图。${description}`);
    byId("front-label").textContent = `${colorNames[state.F[4]]}前${colorNames[state.R[4]]}右`;
  }

  const player = createMovePlayer(drawFrame);
  function show(lesson, start) {
    byId("recognition").textContent = describe(cubeArt.focusPair(start));
    player.show(lesson.alg, start, "绿心朝前，橙心朝右。先在图上找到配对的角和棱。");
  }

  function drawCard(canvas, state) {
    cubeArt.drawCube(canvas, cubeArt.focusPair(state).diagram, false, { scale: 1, markPair: true });
  }

  return { show, drawCard };
})();
