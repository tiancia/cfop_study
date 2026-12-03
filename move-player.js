function createMovePlayer(drawFrame) {
  const byId = id => document.getElementById(id);
  const slider = byId("move-step");
  const directions = { U: "顶", D: "底", F: "前", B: "后", R: "右", L: "左" };
  const rotationFaces = { x: "R", y: "U", z: "F" };
  let frames = [], moves = [], marks = [];
  let step = 0, startHint = "";

  function explainMove(move) {
    const letter = move[0];
    const direction = move.endsWith("'") ? "逆时针" : "顺时针";
    const angle = move.includes("2") ? "180°" : "90°";
    if (letter === "M") {
      if (move.includes("2")) return "把左右两面之间的中层转半圈。";
      return `从前面看，把中列向${move.endsWith("'") ? "上" : "下"}拨 90°。`;
    }
    if (letter === "E") {
      const fromAbove = move.endsWith("'") ? "顺时针" : "逆时针";
      return `从当前顶面往下看，将水平中层${fromAbove}转 ${angle}。`;
    }
    const face = rotationFaces[letter] || letter.toUpperCase();
    const layer = rotationFaces[letter] ? "整个魔方" : letter === face ? "这一层" : "靠这面的两层";
    return `正对${directions[face]}面，将${layer}${direction}转 ${angle}。`;
  }

  // A repeated group highlights the same printed tokens on both passes.
  function writeFormula(algorithm) {
    const formula = byId("algorithm");
    formula.replaceChildren();
    const sequence = [];
    for (const chunk of algorithm.match(/\([^)]+\)2?|\S+/g)) {
      const part = document.createElement("span");
      const grouped = chunk.startsWith("(");
      const repeated = chunk.endsWith(")2");
      if (grouped) part.append("(");
      const written = cubeArt.parseMoves(chunk.replace(/\)2$/, ")"), { keepNotation: true });
      const tokens = written.map((move, i) => {
        const mark = document.createElement("b");
        mark.textContent = move.replaceAll("'", "′");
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
    const done = step === moves.length;
    const action = step ? marks[step - 1].textContent : "起手";
    drawFrame(frames[step], { step, done, action });
    byId("move-label").textContent = action;
    byId("move-hint").textContent = step ? explainMove(moves[step - 1]) : startHint;
    byId("move-count").textContent = `${step} / ${moves.length} 步`;
    byId("back-move").disabled = step === 0;
    byId("forward-move").disabled = done;
    slider.value = step;
    slider.setAttribute("aria-valuetext", `第 ${step} 步，共 ${moves.length} 步，${action}`);
    if (step > 0) marks[step - 1].setAttribute("aria-current", "step");
  }

  function show(algorithm, start, hint) {
    moves = cubeArt.parseMoves(algorithm);
    frames = [start];
    for (const move of moves) frames.push(cubeArt.afterMove(frames[frames.length - 1], move));
    marks = writeFormula(algorithm);
    startHint = hint;
    step = 0;
    slider.max = moves.length;
    showStep(0);
  }

  byId("back-move").addEventListener("click", () => showStep(step - 1));
  byId("forward-move").addEventListener("click", () => showStep(step + 1));
  slider.addEventListener("input", () => showStep(Number(slider.value)));
  return { show };
}
