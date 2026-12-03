const ollView = (() => {
  const byId = id => document.getElementById(id);
  const directions = { U: "上", D: "下", F: "前", B: "后", L: "左", R: "右" };

  function drawFrame(state, { step, done, action }) {
    const yellowFace = Object.keys(state).find(face => state[face][4] === "U");
    const yellow = `${done ? "黄面" : "黄心"}朝${directions[yellowFace]}`;
    const front = `${cubeArt.colorNames[state.F[4]]}心朝前`;
    const phase = done ? "黄面已完成" : step ? `第 ${step} 步` : "起手摆位";
    byId("oll-phase").textContent = phase;
    byId("front-label").textContent = front;
    byId("yellow-facing").textContent = yellow;

    cubeArt.drawCube(byId("physical-cube"), state);
    cubeArt.drawTop(byId("top-diagram"), state);
    const pattern = step ? `当前顶面有 ${state.U.filter(color => color === "U").length} 格黄色。` : byId("recognition").textContent;
    byId("physical-cube").setAttribute("aria-label", `${phase}的立体图。${yellow}，${front}。`);
    byId("top-diagram").setAttribute("aria-label", `${action}的俯视图，下边朝前。${yellow}。${pattern}`);
  }

  const player = createMovePlayer(drawFrame);
  function show(lesson, start) {
    player.show(lesson.alg, start, "黄心朝上、白心朝下，绿心朝前。对照俯视图摆好黄贴纸。");
  }

  return { show, drawCard: cubeArt.drawTop };
})();
