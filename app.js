(() => {
  const byId = id => document.getElementById(id);
  const displayAlg = alg => alg.replaceAll("'", "′");
  function currentCourse() {
    switch (document.body.dataset.module) {
      case "f2l": return { lessons: f2lLessons, groups: f2lGroups, view: f2lView, numbered: true };
      case "pll": return { lessons: pllLessons, groups: pllGroups, view: pllView };
      default: return { lessons: ollLessons, groups: ollGroups, view: ollView };
    }
  }
  const { lessons, groups, view, numbered } = currentCourse();
  const groupOf = lesson => lesson.group ?? Number(lesson.id.split("-")[0]);
  const states = lessons.map(lesson => cubeArt.before(lesson.alg));
  const groupCounts = groups.map((_, i) => lessons.filter(lesson => groupOf(lesson) === i + 1).length);
  const solutionOptions = byId("solution-options");
  let selected = 0;
  let filter = 0;

  function caseLink(id) {
    return "#case-" + id;
  }

  function linkCaseReferences(text) {
    const references = numbered ? /第 (\d+) 式/g : /\b(\d+-\d+)\b/g;
    return text.replace(references, (label, id) =>
      `<a href="${caseLink(id)}" aria-label="查看公式 ${id}">${label}</a>`);
  }

  const cards = lessons.map((lesson, i) => {
    const card = document.createElement("a");
    card.className = "case-card";
    card.href = caseLink(lesson.id);
    const solutionCount = lesson.alternatives?.length
      ? `<span class="card-solutions">${lesson.alternatives.length + 1} 种解法</span>` : "";
    card.innerHTML = `
      <canvas aria-hidden="true"></canvas>
      <span class="card-copy">
        <span class="card-heading"><b>${lesson.id}</b><strong>${lesson.title}</strong>${solutionCount}</span>
        <span class="card-formula" lang="en">${displayAlg(lesson.alg)}</span>
      </span>`;
    view.drawCard(card.querySelector("canvas"), states[i]);
    byId("case-grid").append(card);
    return card;
  });

  const select = byId("group-select");
  const filters = ["全部", ...groups.map(group => group.title)].map((title, i) => {
    const count = i === 0 ? lessons.length : groupCounts[i - 1];
    const groupNumber = i ? `第 ${i} 组` : "";
    if (select) {
      const label = i ? `${groupNumber} · ${title}（${count} 式）` : `全部 ${groups.length} 组（${count} 式）`;
      const option = new Option(label, String(i));
      select.add(option);
      return option;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = `${title || groupNumber}<span class="filter-count">${count}</span>`;
    button.setAttribute("aria-label", [groupNumber, title, `${count} 个公式`].filter(Boolean).join("，"));
    button.addEventListener("click", () => filterCatalog(i));
    byId("group-filters").append(button);
    return button;
  });
  if (select) select.addEventListener("change", () => filterCatalog(Number(select.value)));

  function filterCatalog(group) {
    filter = group;
    if (select) select.value = String(group);
    else filters.forEach((button, i) => button.setAttribute("aria-pressed", String(i === group)));
    cards.forEach((card, i) => { card.hidden = group !== 0 && groupOf(lessons[i]) !== group; });
    byId("catalog-note").textContent = group === 0
      ? `按魔方小站原教程排列，共 ${groups.length} 组、${lessons.length} 式。点选图卡练习。`
      : groups[group - 1].description;
  }

  function showSolutions(lesson, start) {
    function play(solution) {
      view.show(solution, start);
      byId("case-tip").innerHTML = linkCaseReferences(solution.tip);
    }
    play(lesson);
    if (!solutionOptions) return;
    solutionOptions.replaceChildren();
    solutionOptions.hidden = !lesson.alternatives?.length;
    if (solutionOptions.hidden) return;

    for (const solution of [lesson, ...lesson.alternatives]) {
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "solution";
      radio.checked = solution === lesson;
      radio.addEventListener("change", () => play(solution));
      const label = document.createElement("label");
      label.append(radio, solution.label ?? "原式");
      solutionOptions.append(label);
    }
  }

  function renderLesson(index) {
    selected = index;
    const lesson = lessons[index];
    const group = groupOf(lesson);
    byId("case-id").textContent = numbered ? `第 ${lesson.id} 式` : lesson.id;
    byId("case-group").textContent = [`第 ${group} 组`, groups[group - 1].title].filter(Boolean).join("　");
    byId("case-title").textContent = lesson.title;
    if (lesson.recognize) byId("recognition").innerHTML = linkCaseReferences(lesson.recognize);
    showSolutions(lesson, states[index]);
    byId("position").innerHTML = `第 <b>${index + 1}</b> / ${lessons.length} 式`;
    byId("previous").disabled = index === 0;
    byId("next").disabled = index === lessons.length - 1;
    byId("case-status").textContent = `第 ${index + 1} 式，${lesson.title}`;
    cards.forEach((card, i) => {
      if (i === index) card.setAttribute("aria-current", "true");
      else card.removeAttribute("aria-current");
    });
    if (filter && filter !== group) filterCatalog(group);
  }

  function navigate(index) {
    const hash = caseLink(lessons[index].id);
    if (location.hash !== hash) history.pushState(null, "", hash);
    renderLesson(index);
  }

  function hashIndex() {
    return lessons.findIndex(lesson => caseLink(lesson.id) === location.hash);
  }

  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#case-"]');
    if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const index = lessons.findIndex(lesson => caseLink(lesson.id) === link.hash);
    if (index >= 0) {
      navigate(index);
      // A reference inside the old explanation is replaced when the new lesson renders.
      if (!link.isConnected) byId("case-title").focus({ preventScroll: true });
    }
  });
  byId("previous").addEventListener("click", () => navigate(selected - 1));
  byId("next").addEventListener("click", () => navigate(selected + 1));
  window.addEventListener("hashchange", () => {
    const index = hashIndex();
    if (index >= 0) renderLesson(index);
    else if (!location.hash) renderLesson(0);
  });

  const dialog = byId("notation-dialog");
  byId("open-notation").addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  const dock = byId("lesson-dock");
  const lessonPanel = byId("lesson");
  const detailDialog = byId("lesson-dialog");
  const openLesson = byId("open-lesson");
  function measureCompactLesson() {
    if (lessonPanel.parentElement === dock) {
      const height = lessonPanel.getBoundingClientRect().height;
      document.documentElement.style.setProperty("--lesson-height", height + "px");
    }
  }
  function pinLesson() {
    // A viewport-fixed control can receive keyboard focus without scrolling back to its original row.
    dock.classList.toggle("is-pinned", dock.getBoundingClientRect().top <= 0);
  }
  new ResizeObserver(measureCompactLesson).observe(lessonPanel);
  window.addEventListener("scroll", pinLesson, { passive: true });
  window.addEventListener("resize", pinLesson);
  openLesson.addEventListener("click", () => {
    detailDialog.append(lessonPanel);
    detailDialog.showModal();
  });
  detailDialog.addEventListener("close", () => {
    dock.append(lessonPanel);
    measureCompactLesson();
    openLesson.focus({ preventScroll: true });
  });
  detailDialog.addEventListener("click", event => {
    if (event.target === detailDialog) detailDialog.close();
  });
  cubeArt.drawCube(byId("brand-cube"), cubeArt.before(""), false);
  filterCatalog(0);
  renderLesson(Math.max(0, hashIndex()));
  measureCompactLesson();
  pinLesson();
})();
