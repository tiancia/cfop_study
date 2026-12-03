const f2lView = (() => {
  const byId = id => document.getElementById(id);
  const directions = { U: "上", D: "下", F: "前", B: "后", R: "右", L: "左" };
  const colorNames = { U: "黄", D: "白", F: "绿", B: "蓝", R: "橙", L: "红" };
  const notation = move => move.replaceAll("'", "′");
  const slider = byId("move-step");
  let frames = [], moves = [], marks = [];
  let step = 0;

  function locationOf(piece) {
    const sides = Object.values(piece);
    const layer = sides.includes("U") ? "顶层" : sides.includes("D") ? "底层" : "中层";
    const position = ["L", "R", "F", "B"].filter(face => sides.includes(face)).map(face => directions[face]).join("");
    return layer + position + (sides.length === 3 ? "角" : "棱");
  }

  function describe({ corner, edge }) {
    return `白绿橙角在${locationOf(corner)}，白贴朝${directions[corner.D]}。绿橙棱在${locationOf(edge)}，绿贴朝${directions[edge.F]}。`;
  }

  function explainMove(move) {
    const direction = move.endsWith("'") ? "逆时针" : "顺时针";
    const angle = move.includes("2") ? "180°" : "90°";
    if (move[0] === "y") return `从上往下看，将整个魔方${direction}转 ${angle}，按新的正面继续。`;
    if (move[0] === "d") return `从下往上看，将底下两层${direction}转 ${angle}，顶层留在原位。`;
    return `正对${directions[move[0]]}面，将这一层${direction}转 ${angle}。`;
  }

  // Repeated groups share the same printed tokens on both passes.
  function writeFormula(algorithm) {
    const formula = byId("algorithm");
    formula.replaceChildren();
    const sequence = [];
    for (const chunk of algorithm.match(/\([^)]+\)2?|\S+/g)) {
      const part = document.createElement("span");
      const grouped = chunk.startsWith("(");
      const repeated = chunk.endsWith(")2");
      if (grouped) part.append("(");
      const tokens = cubeArt.parseMoves(chunk.replace(/\)2$/, ")")).map((move, i) => {
        const mark = document.createElement("b");
        mark.textContent = notation(move);
        if (i) part.append(" ");
        part.append(mark);
        return mark;
      });
      if (grouped) part.append(repeated ? ")2" : ")");
      formula.append(part, " ");
      sequence.push(...tokens);
      if (repeated) sequence.push(...tokens);
    }
    return sequence;
  }

  function showStep(next) {
    if (step > 0) marks[step - 1].removeAttribute("aria-current");
    step = next;
    const state = frames[step];
    const pair = cubeArt.focusPair(state);
    const orientation = `${colorNames[state.F[4]]}心朝前，${colorNames[state.R[4]]}心朝右`;
    const description = `${orientation}。${describe(pair)}`;
    const done = step === moves.length;
    const action = step ? notation(moves[step - 1]) : "起手";
    const hint = step ? explainMove(moves[step - 1]) : "绿心朝前，橙心朝右。先在图上找到配对的角和棱。";
    const paired = pair.corner.F === pair.edge.F && pair.corner.R === pair.edge.R;
    byId("pair-status").textContent = done ? "角棱已入槽" : paired ? "角棱已配对" : "目标角棱";
    cubeArt.drawCube(byId("physical-cube"), pair.diagram, true, { markPair: true });
    cubeArt.drawNet(byId("pair-net"), pair.diagram);
    byId("physical-cube").setAttribute("aria-label", `${action}的立体图。${description}`);
    byId("pair-net").setAttribute("aria-label", `${action}的六面展开图。${description}`);
    byId("front-label").textContent = `${colorNames[state.F[4]]}前${colorNames[state.R[4]]}右`;
    byId("move-label").textContent = action;
    byId("move-hint").textContent = hint;
    byId("move-count").textContent = `${step} / ${moves.length} 步`;
    byId("back-move").disabled = step === 0;
    byId("forward-move").disabled = done;
    slider.value = step;
    slider.setAttribute("aria-valuetext", `第 ${step} 步，共 ${moves.length} 步，${action}`);
    if (step > 0) marks[step - 1].setAttribute("aria-current", "step");
  }

  function show(lesson, start) {
    moves = cubeArt.parseMoves(lesson.alg);
    frames = [start];
    for (const move of moves) frames.push(cubeArt.afterMove(frames[frames.length - 1], move));
    marks = writeFormula(lesson.alg);
    step = 0;
    slider.max = moves.length;
    byId("recognition").textContent = describe(cubeArt.focusPair(start));
    showStep(0);
  }

  function drawCard(canvas, state) {
    cubeArt.drawCube(canvas, cubeArt.focusPair(state).diagram, false, { scale: 1, markPair: true });
  }

  byId("back-move").addEventListener("click", () => showStep(step - 1));
  byId("forward-move").addEventListener("click", () => showStep(step + 1));
  slider.addEventListener("input", () => showStep(Number(slider.value)));
  return { show, drawCard };
})();
