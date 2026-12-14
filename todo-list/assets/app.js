const TASKS_KEY = "mytasks.v3";
const LEGACY_TASKS_KEY = "mytasks.v2";
const HISTORY_KEY = "mytasks.history.v1";
const SETTINGS_KEY = "mytasks.settings.v1";

const SEED_TASKS = [
  { title: "Ответить на письма", status: "todo", flagged: false, time: "09:00" },
  { title: "Подготовить презентацию", status: "todo", flagged: false, time: "11:30" },
  { title: "Планёрка с командой", status: "progress", flagged: false, time: "13:00" },
  { title: "Проверить отчёт", status: "todo", flagged: false, time: "15:30" },
  { title: "Тренировка", status: "done", flagged: true, time: "07:00" }
];

const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const STATUSES = ["todo", "progress", "done"];
const FILTERS = ["all", "todo", "progress", "done"];
const MODES = ["tasks", "history", "archive"];

const EMPTY_STATES = {
  all: ["Список пуст", "Добавьте первую задачу в поле ниже"],
  todo: ["Очередь пуста", "Все задачи уже начаты или выполнены"],
  progress: ["В работе ничего нет", "Нажмите ▶ на карточке, чтобы взять задачу в работу"],
  done: ["Выполненных задач нет", "Отметьте задачу кружком слева"]
};

const EVENT_ICONS = {
  created: '<path d="M12 5v14M5 12h14"/>',
  edited: '<path d="M4 20h4l10-10-4-4L4 16v4zM13.5 6.5l4 4"/>',
  done: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  undone: '<path d="M9 7L5 11l4 4M5 11h9a5 5 0 0 1 0 10h-2"/>',
  started: '<path d="M9 6.5v11l9-5.5z"/>',
  stopped: '<path d="M9 6.5v11l9-5.5z"/>',
  removed: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  restored: '<path d="M9 7L5 11l4 4M5 11h9a5 5 0 0 1 0 10h-2"/>',
  flagged: '<path d="M6 20V4M6 4.5h11l-1.6 3.8L17 12H6"/>',
  unflagged: '<path d="M6 20V4M6 4.5h11l-1.6 3.8L17 12H6"/>',
  cleared: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  reset: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>'
};

const els = {
  list: document.getElementById("taskList"),
  empty: document.getElementById("emptyState"),
  emptyTitle: document.getElementById("emptyTitle"),
  emptyHint: document.getElementById("emptyHint"),
  taskTemplate: document.getElementById("taskTemplate"),
  editorTemplate: document.getElementById("editorTemplate"),
  composer: document.getElementById("composer"),
  input: document.getElementById("taskInput"),
  timeInput: document.getElementById("taskTime"),
  pageTitle: document.getElementById("pageTitle"),
  pageSubtitle: document.getElementById("pageSubtitle"),
  searchBox: document.getElementById("searchBox"),
  tabs: document.getElementById("tabs"),
  tasksBar: document.getElementById("tasksBar"),
  journalBar: document.getElementById("journalBar"),
  journalCaption: document.getElementById("journalCaption"),
  clearHistory: document.getElementById("clearHistory"),
  sidebar: document.getElementById("sidebar"),
  sidebarNav: document.getElementById("sidebarNav"),
  journalNav: document.getElementById("journalNav"),
  scrim: document.getElementById("scrim"),
  menuBtn: document.getElementById("menuBtn"),
  drawerClose: document.getElementById("drawerClose"),
  moreBtn: document.getElementById("moreBtn"),
  moreMenu: document.getElementById("moreMenu"),
  search: document.getElementById("search"),
  sort: document.getElementById("sort"),
  flagFilter: document.getElementById("flagFilter"),
  caption: document.getElementById("listCaption"),
  progressPct: document.getElementById("progressPct"),
  progressBar: document.getElementById("progressBar"),
  progressText: document.getElementById("progressText"),
  progressTrack: document.getElementById("progressTrack"),
  scrollArea: document.getElementById("scrollArea"),
  historyList: document.getElementById("historyList"),
  archiveList: document.getElementById("archiveList"),
  agendaList: document.getElementById("agendaList"),
  agendaEmpty: document.getElementById("agendaEmpty"),
  live: document.getElementById("live"),
  dialog: document.getElementById("confirmDialog"),
  dialogTitle: document.getElementById("dialogTitle"),
  dialogText: document.getElementById("dialogText"),
  dialogOk: document.getElementById("dialogOk"),
  dialogCancel: document.getElementById("dialogCancel")
};

const state = {
  tasks: [],
  history: [],
  mode: "tasks",
  filter: "all",
  flaggedOnly: false,
  query: "",
  sort: "manual",
  editingId: null,
  lastDeleted: null
};

let toastTimer = null;
let dialogAction = null;

function uid() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

function nowTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function timeLabel(timestamp) {
  const date = new Date(timestamp);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function startOfDay(timestamp) {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function dayLabel(timestamp) {
  const today = startOfDay(Date.now());
  const day = startOfDay(timestamp);
  if (day === today) return "Сегодня";
  if (day === today - 86400000) return "Вчера";
  const date = new Date(timestamp);
  const year = date.getFullYear() === new Date().getFullYear() ? "" : ` ${date.getFullYear()}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}${year}`;
}

function fullDate(timestamp) {
  const date = new Date(timestamp);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function plural(count, forms) {
  const n = Math.abs(count) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return forms[2];
  if (n1 > 1 && n1 < 5) return forms[1];
  if (n1 === 1) return forms[0];
  return forms[2];
}

function tasksLabel(count) {
  return `${count} ${plural(count, ["задача", "задачи", "задач"])}`;
}

function eventsLabel(count) {
  return `${count} ${plural(count, ["событие", "события", "событий"])}`;
}

function normalizeTask(raw) {
  const task = raw && typeof raw === "object" ? raw : {};
  const status = STATUSES.includes(task.status) ? task.status : "todo";
  return {
    id: String(task.id || uid()),
    title: String(task.title || "").trim().slice(0, 140),
    status,
    flagged: Boolean(task.flagged),
    time: /^\d{1,2}:\d{2}$/.test(task.time || "") ? task.time : "",
    order: Number.isFinite(task.order) ? task.order : Date.parse(task.createdAt) || Date.now(),
    completedAt: status === "done" ? (Number.isFinite(task.completedAt) ? task.completedAt : Date.now()) : null
  };
}

function normalizeEvent(raw) {
  const event = raw && typeof raw === "object" ? raw : {};
  return {
    id: String(event.id || uid()),
    type: EVENT_ICONS[event.type] ? event.type : "created",
    text: String(event.text || "").slice(0, 220),
    at: Number.isFinite(event.at) ? event.at : Date.now()
  };
}

function seedTasks() {
  const base = Date.now();
  return SEED_TASKS.map((task, index) => normalizeTask({
    ...task,
    id: uid(),
    order: index,
    completedAt: task.status === "done" ? base - 3 * 3600000 : null
  }));
}

function seedHistory() {
  const base = startOfDay(Date.now());
  const items = [
    { type: "created", text: "Добавлена задача «Ответить на письма»", at: base + 8 * 3600000 },
    { type: "created", text: "Добавлена задача «Подготовить презентацию»", at: base + 8 * 3600000 + 600000 },
    { type: "created", text: "Добавлена задача «Проверить отчёт»", at: base + 8 * 3600000 + 1200000 },
    { type: "started", text: "Взята в работу «Планёрка с командой»", at: base + 9 * 3600000 },
    { type: "created", text: "Добавлена задача «Тренировка»", at: base + 7 * 3600000 },
    { type: "done", text: "Выполнена «Тренировка»", at: base + 7 * 3600000 + 1800000 }
  ];
  return items
    .filter((item) => item.at <= Date.now())
    .sort((a, b) => b.at - a.at)
    .map((item) => normalizeEvent({ ...item, at: Math.min(item.at, Date.now()) }));
}

function loadState() {
  let storedTasks = null;
  let storedHistory = null;
  let settings = null;

  try {
    storedTasks = JSON.parse(localStorage.getItem(TASKS_KEY) || localStorage.getItem(LEGACY_TASKS_KEY) || "null");
    storedHistory = JSON.parse(localStorage.getItem(HISTORY_KEY) || "null");
    settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
  } catch (error) {
    storedTasks = null;
  }

  if (Array.isArray(storedTasks)) {
    state.tasks = storedTasks.map(normalizeTask).filter((task) => task.title);
  } else {
    state.tasks = seedTasks();
  }

  state.history = Array.isArray(storedHistory)
    ? storedHistory.map(normalizeEvent).filter((event) => event.text)
    : seedHistory();

  if (settings && ["manual", "time", "title"].includes(settings.sort)) state.sort = settings.sort;
  els.sort.value = state.sort;
}

function saveTasks() {
  try {
    localStorage.setItem(TASKS_KEY, JSON.stringify(state.tasks));
    localStorage.removeItem(LEGACY_TASKS_KEY);
  } catch (error) {
    showToast("Не удалось сохранить задачи в браузере");
  }
}

function saveHistory() {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
  } catch (error) {
    /* журнал не критичен для работы списка */
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ sort: state.sort }));
  } catch (error) {
    /* настройки не критичны */
  }
}

function logEvent(type, text) {
  state.history.unshift({ id: uid(), type, text, at: Date.now() });
  if (state.history.length > 200) state.history.length = 200;
  saveHistory();
}

function counts() {
  const result = { all: state.tasks.length, todo: 0, progress: 0, done: 0, flagged: 0, events: state.history.length, archive: 0 };
  state.tasks.forEach((task) => {
    result[task.status] += 1;
    if (task.flagged) result.flagged += 1;
  });
  result.archive = result.done;
  return result;
}

function visibleTasks() {
  const query = state.query.trim().toLowerCase();

  let items = state.tasks.filter((task) => {
    if (state.filter !== "all" && task.status !== state.filter) return false;
    if (state.flaggedOnly && !task.flagged) return false;
    if (query && !task.title.toLowerCase().includes(query)) return false;
    return true;
  });

  if (state.sort === "time") {
    items = [...items].sort((a, b) => {
      if (!a.time && !b.time) return a.order - b.order;
      if (!a.time) return 1;
      if (!b.time) return -1;
      return a.time.localeCompare(b.time);
    });
  } else if (state.sort === "title") {
    items = [...items].sort((a, b) => a.title.localeCompare(b.title, "ru"));
  }

  return items;
}

function renderProgress() {
  const total = state.tasks.length;
  const done = state.tasks.filter((task) => task.status === "done").length;
  const percent = total ? Math.round((done / total) * 100) : 0;

  els.progressPct.textContent = `${percent}%`;
  els.progressBar.style.width = `${percent}%`;
  els.progressTrack.setAttribute("aria-valuenow", String(percent));
  els.progressText.textContent = total
    ? `Выполнено ${done} из ${total} ${plural(total, ["задачи", "задач", "задач"])}`
    : "Пока нет задач";
}

function renderCounts() {
  const values = counts();
  document.querySelectorAll("[data-count]").forEach((node) => {
    node.textContent = values[node.dataset.count];
  });
  els.flagFilter.querySelector("b").textContent = values.flagged;
}

function renderNav() {
  const tasksMode = state.mode === "tasks";

  els.sidebarNav.querySelectorAll("[data-filter]").forEach((btn) => {
    const active = tasksMode && btn.dataset.filter === state.filter;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-current", active ? "true" : "false");
  });

  els.journalNav.querySelectorAll("[data-mode]").forEach((btn) => {
    const active = !tasksMode && btn.dataset.mode === state.mode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-current", active ? "true" : "false");
  });

  els.tabs.querySelectorAll("[data-filter]").forEach((btn) => {
    const active = btn.dataset.filter === state.filter;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
    btn.tabIndex = active ? 0 : -1;
  });

  els.flagFilter.classList.toggle("is-on", state.flaggedOnly);
  els.flagFilter.setAttribute("aria-pressed", String(state.flaggedOnly));
}

function renderHeader() {
  if (state.mode === "tasks") {
    els.pageTitle.textContent = "Мои задачи";
    els.pageSubtitle.textContent = fullDate(Date.now());
  } else if (state.mode === "history") {
    els.pageTitle.textContent = "История";
    els.pageSubtitle.textContent = "Что происходило со списком";
  } else {
    els.pageTitle.textContent = "Архив";
    els.pageSubtitle.textContent = "Выполненные задачи по дням";
  }
}

function renderModeVisibility() {
  const tasksMode = state.mode === "tasks";
  const historyMode = state.mode === "history";

  els.searchBox.hidden = !tasksMode;
  els.tabs.hidden = !tasksMode;
  els.tasksBar.hidden = !tasksMode;
  els.journalBar.hidden = tasksMode;
  els.composer.hidden = !tasksMode;
  els.historyList.hidden = !historyMode;
  els.archiveList.hidden = state.mode !== "archive";
  els.list.hidden = !tasksMode;
  els.empty.hidden = true;  els.clearHistory.hidden = !historyMode;
}

function buildCard(task) {
  const node = els.taskTemplate.content.firstElementChild.cloneNode(true);
  node.dataset.id = task.id;
  node.classList.toggle("is-done", task.status === "done");
  node.classList.toggle("is-progress", task.status === "progress");
  node.classList.toggle("is-flagged", task.flagged);

  node.querySelector(".task__title").textContent = task.title;

  const meta = node.querySelector(".task__meta");
  if (task.time) {
    node.querySelector(".task__time").textContent = task.time;
  } else {
    meta.querySelector(".task__time").remove();
    meta.querySelector("svg").remove();
  }

  const check = node.querySelector(".task__check");
  const isDone = task.status === "done";
  check.setAttribute("aria-pressed", String(isDone));
  check.setAttribute("aria-label", isDone ? `Снять отметку: ${task.title}` : `Отметить выполненной: ${task.title}`);
  check.title = isDone ? "Снять отметку" : "Отметить выполненной";

  const flagBtn = node.querySelector('[data-action="flag"]');
  flagBtn.classList.toggle("is-on", task.flagged);
  flagBtn.setAttribute("aria-pressed", String(task.flagged));
  flagBtn.setAttribute("aria-label", task.flagged ? "Снять важность" : "Пометить важной");
  flagBtn.title = task.flagged ? "Снять важность" : "Пометить важной";

  const progressBtn = node.querySelector('[data-action="progress"]');
  const inProgress = task.status === "progress";
  progressBtn.classList.toggle("is-on", inProgress);
  progressBtn.setAttribute("aria-pressed", String(inProgress));
  progressBtn.setAttribute("aria-label", inProgress ? "Вернуть в очередь" : "Перевести в работу");
  progressBtn.title = inProgress ? "Вернуть в очередь" : "Перевести в работу";

  return node;
}

function buildEditor(task) {
  const node = els.editorTemplate.content.firstElementChild.cloneNode(true);
  node.dataset.id = task.id;

  const form = node.querySelector(".editor");
  const titleInput = node.querySelector(".editor__title");
  const timeInput = node.querySelector(".editor__time input");
  const flagBtn = node.querySelector('[data-editor="flag"]');

  titleInput.value = task.title;
  timeInput.value = task.time;
  flagBtn.classList.toggle("is-on", task.flagged);
  flagBtn.setAttribute("aria-pressed", String(task.flagged));

  flagBtn.addEventListener("click", () => {
    flagBtn.classList.toggle("is-on");
    flagBtn.setAttribute("aria-pressed", String(flagBtn.classList.contains("is-on")));
  });

  node.querySelector('[data-editor="cancel"]').addEventListener("click", () => {
    state.editingId = null;
    render();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = titleInput.value.trim().replace(/\s+/g, " ");
    if (!title) {
      titleInput.focus();
      return;
    }
    const target = state.tasks.find((item) => item.id === task.id);
    if (target) {
      target.title = title.slice(0, 140);
      target.time = timeInput.value || "";
      target.flagged = flagBtn.classList.contains("is-on");
      logEvent("edited", `Изменена задача «${target.title}»`);
    }
    state.editingId = null;
    saveTasks();
    render();
    announce("Задача обновлена");
    showToast("Изменения сохранены");
  });

  form.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      state.editingId = null;
      render();
    }
  });

  requestAnimationFrame(() => {
    titleInput.focus();
    titleInput.setSelectionRange(titleInput.value.length, titleInput.value.length);
  });

  return node;
}

function renderList() {
  const items = visibleTasks();
  els.list.textContent = "";

  if (!items.length) {
    const total = state.tasks.length;
    let title;
    let hint;

    if (state.query.trim()) {
      title = "Ничего не найдено";
      hint = "Попробуйте изменить запрос или сбросить фильтры";
    } else if (!total) {
      [title, hint] = EMPTY_STATES.all;
    } else {
      [title, hint] = EMPTY_STATES[state.filter] || EMPTY_STATES.all;
      if (state.flaggedOnly) {
        title = "Важных задач нет";
        hint = "Отметьте задачу флажком, чтобы она попала сюда";
      }
    }

    els.emptyTitle.textContent = title;
    els.emptyHint.textContent = hint;
    els.empty.hidden = false;
    return;
  }

  els.empty.hidden = true;

  items.forEach((task) => {
    els.list.append(task.id === state.editingId ? buildEditor(task) : buildCard(task));
  });
}

function renderCaption() {
  const shown = visibleTasks().length;
  const total = state.tasks.length;

  if (state.query.trim()) {
    els.caption.textContent = `Найдено: ${tasksLabel(shown)}`;
    return;
  }
  if (state.filter === "all" && !state.flaggedOnly) {
    els.caption.textContent = tasksLabel(total);
    return;
  }
  els.caption.textContent = `${tasksLabel(shown)} из ${total}`;
}

function renderHistory() {
  els.historyList.textContent = "";

  if (!state.history.length) {
    els.historyList.innerHTML = '<div class="empty"><span class="empty__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg></span><p class="empty__title">История пуста</p><p class="empty__hint">Здесь появятся все действия со списком</p></div>';
    els.journalCaption.textContent = "0 событий";
    return;
  }

  const groups = new Map();
  state.history.forEach((event) => {
    const key = startOfDay(event.at);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(event);
  });

  const keys = [...groups.keys()].sort((a, b) => b - a);
  els.journalCaption.textContent = `${eventsLabel(state.history.length)} · по дням`;

  keys.forEach((key) => {
    const section = document.createElement("section");
    section.className = "day";

    const heading = document.createElement("h2");
    heading.className = "day__title";
    heading.textContent = dayLabel(key);

    const count = document.createElement("span");
    count.className = "day__count";
    count.textContent = String(groups.get(key).length);
    heading.append(count);

    const list = document.createElement("ul");
    list.className = "events";

    groups.get(key).forEach((event) => {
      const item = document.createElement("li");
      item.className = `event event--${event.type}`;

      const icon = document.createElement("span");
      icon.className = "event__icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = `<svg viewBox="0 0 24 24">${EVENT_ICONS[event.type]}</svg>`;

      const text = document.createElement("span");
      text.className = "event__text";
      text.textContent = event.text;

      const time = document.createElement("time");
      time.className = "event__time";
      time.dateTime = new Date(event.at).toISOString();
      time.textContent = timeLabel(event.at);

      item.append(icon, text, time);
      list.append(item);
    });

    section.append(heading, list);
    els.historyList.append(section);
  });
}

function renderArchive() {
  els.archiveList.textContent = "";

  const done = state.tasks
    .filter((task) => task.status === "done")
    .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));

  if (!done.length) {
    els.archiveList.innerHTML = '<div class="empty"><span class="empty__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM3 5h18v3H3zM10 12h4"/></svg></span><p class="empty__title">Архив пуст</p><p class="empty__hint">Выполненные задачи будут собираться здесь по дням</p></div>';
    els.journalCaption.textContent = "0 выполненных";
    return;
  }

  const groups = new Map();
  done.forEach((task) => {
    const key = startOfDay(task.completedAt || Date.now());
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(task);
  });

  const keys = [...groups.keys()].sort((a, b) => b - a);
  els.journalCaption.textContent = `${tasksLabel(done.length)} · по дням`;

  keys.forEach((key) => {
    const section = document.createElement("section");
    section.className = "day";

    const heading = document.createElement("h2");
    heading.className = "day__title";
    heading.textContent = dayLabel(key);

    const count = document.createElement("span");
    count.className = "day__count";
    count.textContent = String(groups.get(key).length);
    heading.append(count);

    const list = document.createElement("ul");
    list.className = "archive__list";

    groups.get(key).forEach((task) => {
      const item = document.createElement("li");
      item.className = "archive__item";

      const icon = document.createElement("span");
      icon.className = "archive__icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>';

      const body = document.createElement("div");
      body.className = "archive__body";

      const title = document.createElement("p");
      title.className = "archive__title";
      title.textContent = task.title;

      const meta = document.createElement("p");
      meta.className = "archive__meta";
      const parts = [];
      if (task.time) parts.push(`на ${task.time}`);
      parts.push(`выполнено в ${timeLabel(task.completedAt || Date.now())}`);
      meta.textContent = parts.join(" · ");

      body.append(title, meta);

      const back = document.createElement("button");
      back.type = "button";
      back.className = "btn btn--ghost btn--small";
      back.dataset.archiveReturn = task.id;
      back.textContent = "Вернуть";
      back.title = "Вернуть задачу в список";

      item.append(icon, body, back);
      list.append(item);
    });

    section.append(heading, list);
    els.archiveList.append(section);
  });
}

function renderAgenda() {
  const pending = state.tasks
    .filter((task) => task.status !== "done")
    .sort((a, b) => {
      if (!a.time && !b.time) return a.order - b.order;
      if (!a.time) return 1;
      if (!b.time) return -1;
      return a.time.localeCompare(b.time);
    })
    .slice(0, 4);

  els.agendaList.textContent = "";
  els.agendaEmpty.hidden = pending.length > 0;

  pending.forEach((task) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "agenda__item";
    btn.dataset.id = task.id;
    btn.title = task.title;

    const time = document.createElement("span");
    time.className = "agenda__time";
    time.textContent = task.time || "—";

    const name = document.createElement("span");
    name.className = "agenda__name";
    name.textContent = task.title;

    btn.append(time, name);
    li.append(btn);
    els.agendaList.append(li);
  });
}

function render() {
  renderModeVisibility();
  renderNav();
  renderCounts();
  renderHeader();
  renderProgress();
  renderAgenda();

  if (state.mode === "tasks") {
    renderCaption();
    renderList();
  } else if (state.mode === "history") {
    renderHistory();
  } else {
    renderArchive();
  }
}

function announce(message) {
  els.live.textContent = message;
}

function setMode(mode) {
  if (!MODES.includes(mode)) return;
  state.mode = mode;
  state.editingId = null;
  closeDrawer();
  closeMenu();
  render();
  if (els.scrollArea) els.scrollArea.scrollTop = 0;
}

function setFilter(filter) {
  if (!FILTERS.includes(filter)) return;
  state.mode = "tasks";
  state.filter = filter;
  state.editingId = null;
  closeDrawer();
  render();
}

function toggleFlaggedOnly() {
  state.flaggedOnly = !state.flaggedOnly;
  render();
}

function findTask(id) {
  return state.tasks.find((task) => task.id === id);
}

function toggleDone(id) {
  const task = findTask(id);
  if (!task) return;

  if (task.status === "done") {
    task.status = "todo";
    task.completedAt = null;
    logEvent("undone", `Возвращена в работу «${task.title}»`);
  } else {
    task.status = "done";
    task.completedAt = Date.now();
    logEvent("done", `Выполнена «${task.title}»`);
  }

  state.editingId = null;
  saveTasks();
  render();
  announce(task.status === "done" ? `Выполнено: ${task.title}` : `Возвращено в очередь: ${task.title}`);
}

function toggleProgress(id) {
  const task = findTask(id);
  if (!task) return;

  if (task.status === "progress") {
    task.status = "todo";
    logEvent("stopped", `Возвращена в очередь «${task.title}»`);
  } else {
    task.status = "progress";
    task.completedAt = null;
    logEvent("started", `Взята в работу «${task.title}»`);
  }

  saveTasks();
  render();
  announce(task.status === "progress" ? `В работе: ${task.title}` : `В очереди: ${task.title}`);
}

function toggleFlag(id) {
  const task = findTask(id);
  if (!task) return;
  task.flagged = !task.flagged;
  logEvent(task.flagged ? "flagged" : "unflagged", task.flagged ? `Помечена важной «${task.title}»` : `Снята важность «${task.title}»`);
  saveTasks();
  render();
  announce(task.flagged ? `Помечено важным: ${task.title}` : `Снята важность: ${task.title}`);
}

function removeTask(id) {
  const index = state.tasks.findIndex((task) => task.id === id);
  if (index === -1) return;

  state.lastDeleted = { task: state.tasks[index], index };
  state.tasks.splice(index, 1);
  if (state.editingId === id) state.editingId = null;
  logEvent("removed", `Удалена задача «${state.lastDeleted.task.title}»`);
  saveTasks();
  render();
  announce(`Удалено: ${state.lastDeleted.task.title}`);
  showToast(`Удалено: «${state.lastDeleted.task.title}»`, "Вернуть", undoRemove);
}

function undoRemove() {
  if (!state.lastDeleted) return;
  const { task, index } = state.lastDeleted;
  state.tasks.splice(Math.min(index, state.tasks.length), 0, task);
  state.lastDeleted = null;
  logEvent("restored", `Восстановлена задача «${task.title}»`);
  saveTasks();
  render();
  announce(`Восстановлено: ${task.title}`);
  hideToast();
}

function returnFromArchive(id) {
  const task = findTask(id);
  if (!task || task.status !== "done") return;
  task.status = "todo";
  task.completedAt = null;
  logEvent("undone", `Возвращена в список «${task.title}»`);
  saveTasks();
  render();
  announce(`Задача возвращена в список: ${task.title}`);
  showToast(`«${task.title}» возвращена в список`);
}

function addTask(rawTitle, rawTime) {
  const title = rawTitle.trim().replace(/\s+/g, " ");
  if (!title) {
    els.input.focus();
    return;
  }

  const time = /^\d{1,2}:\d{2}$/.test(rawTime || "") ? rawTime : "";

  state.tasks.unshift({
    id: uid(),
    title: title.slice(0, 140),
    status: "todo",
    flagged: false,
    time,
    order: Date.now(),
    completedAt: null
  });

  logEvent("created", `Добавлена задача «${title.slice(0, 140)}»${time ? ` на ${time}` : ""}`);

  if (state.mode !== "tasks") state.mode = "tasks";
  if (state.filter !== "all" || state.flaggedOnly) {
    state.filter = "all";
    state.flaggedOnly = false;
  }

  const query = state.query.trim().toLowerCase();
  if (query && !title.toLowerCase().includes(query)) {
    state.query = "";
    els.search.value = "";
  }

  saveTasks();
  render();
  if (els.scrollArea) els.scrollArea.scrollTop = 0;
  announce(`Добавлено: ${title}`);
}

function dialogOpen({ title, text, okLabel, onConfirm }) {
  els.dialogTitle.textContent = title;
  els.dialogText.textContent = text;
  els.dialogOk.textContent = okLabel;
  dialogAction = onConfirm;
  if (typeof els.dialog.showModal === "function") {
    els.dialog.showModal();
  } else if (window.confirm(`${title}\n${text}`)) {
    onConfirm();
  }
}

function closeMenu() {
  els.moreMenu.hidden = true;
  els.moreBtn.setAttribute("aria-expanded", "false");
}

function toggleMenu() {
  const willOpen = els.moreMenu.hidden;
  els.moreMenu.hidden = !willOpen;
  els.moreBtn.setAttribute("aria-expanded", String(willOpen));
}

function openDrawer() {
  els.sidebar.classList.add("is-open");
  els.scrim.hidden = false;
  els.menuBtn.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden";
}

function closeDrawer() {
  if (!els.sidebar.classList.contains("is-open")) return;
  els.sidebar.classList.remove("is-open");
  els.scrim.hidden = true;
  els.menuBtn.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
}

function showToast(message, actionLabel, onAction) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.innerHTML = '<span class="toast__text"></span><button class="toast__btn" type="button"></button>';
    document.body.append(toast);
  }

  toast.querySelector(".toast__text").textContent = message;
  const btn = toast.querySelector(".toast__btn");
  btn.textContent = actionLabel || "";
  btn.hidden = !actionLabel;
  btn.onclick = onAction || null;

  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 6000);
}

function hideToast() {
  const toast = document.getElementById("toast");
  if (toast) toast.classList.remove("is-visible");
  clearTimeout(toastTimer);
}

function jumpToTask(id) {
  if (!id) return;

  state.mode = "tasks";
  state.filter = "all";
  state.flaggedOnly = false;
  state.query = "";
  state.editingId = null;
  els.search.value = "";
  render();
  closeDrawer();

  const node = [...els.list.children].find((item) => item.dataset.id === id);
  if (!node) return;
  node.scrollIntoView({ block: "center", behavior: "smooth" });
  node.classList.add("is-flash");
  setTimeout(() => node.classList.remove("is-flash"), 1500);
}

function openClearDone() {
  const done = state.tasks.filter((task) => task.status === "done").length;
  if (!done) {
    showToast("Выполненных задач нет");
    return;
  }
  dialogOpen({
    title: "Удалить выполненные?",
    text: `Будет удалено ${done} ${plural(done, ["задача", "задачи", "задач"])}. Действие нельзя отменить.`,
    okLabel: "Удалить",
    onConfirm: () => {
      state.tasks = state.tasks.filter((task) => task.status !== "done");
      logEvent("cleared", `Удалено выполненных задач: ${done}`);
      saveTasks();
      render();
      announce(`Удалено выполненных: ${done}`);
      showToast(`Удалено выполненных: ${done}`);
    }
  });
}

els.list.addEventListener("click", (event) => {
  const taskEl = event.target.closest(".task");
  if (!taskEl || taskEl.classList.contains("task--editing")) return;

  const id = taskEl.dataset.id;

  if (event.target.closest(".task__check")) {
    toggleDone(id);
    return;
  }

  const actionBtn = event.target.closest("[data-action]");
  if (!actionBtn) return;

  const action = actionBtn.dataset.action;
  if (action === "delete") removeTask(id);
  else if (action === "flag") toggleFlag(id);
  else if (action === "progress") toggleProgress(id);
  else if (action === "edit") {
    state.editingId = id;
    render();
  }
});

els.list.addEventListener("dblclick", (event) => {
  const title = event.target.closest(".task__title");
  if (!title) return;
  const taskEl = title.closest(".task");
  if (!taskEl || taskEl.classList.contains("task--editing")) return;
  state.editingId = taskEl.dataset.id;
  render();
});

els.archiveList.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-archive-return]");
  if (btn) returnFromArchive(btn.dataset.archiveReturn);
});

els.composer.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask(els.input.value, els.timeInput.value);
  els.input.value = "";
  els.timeInput.value = nowTime();
  els.input.focus();
});

els.sidebarNav.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-filter]");
  if (btn) setFilter(btn.dataset.filter);
});

els.journalNav.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-mode]");
  if (btn) setMode(btn.dataset.mode);
});

els.tabs.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-filter]");
  if (btn) setFilter(btn.dataset.filter);
});

els.tabs.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  const buttons = [...els.tabs.querySelectorAll("[data-filter]")];
  const current = buttons.findIndex((btn) => btn.classList.contains("is-active"));
  const step = event.key === "ArrowRight" ? 1 : -1;
  const next = (current + step + buttons.length) % buttons.length;
  event.preventDefault();
  setFilter(buttons[next].dataset.filter);
  buttons[next].focus();
});

els.search.addEventListener("input", () => {
  state.query = els.search.value;
  state.editingId = null;
  render();
});

els.sort.addEventListener("change", () => {
  state.sort = els.sort.value;
  saveSettings();
  render();
});

els.flagFilter.addEventListener("click", toggleFlaggedOnly);

els.timeInput.addEventListener("click", () => {
  if (typeof els.timeInput.showPicker === "function") {
    try {
      els.timeInput.showPicker();
    } catch (error) {
      /* браузер может запретить вызов — тогда работает обычный ввод */
    }
  }
});

els.agendaList.addEventListener("click", (event) => {
  const btn = event.target.closest(".agenda__item");
  if (btn) jumpToTask(btn.dataset.id);
});

els.clearHistory.addEventListener("click", () => {
  if (!state.history.length) {
    showToast("История уже пуста");
    return;
  }
  dialogOpen({
    title: "Очистить историю?",
    text: "Записи журнала будут удалены. Сами задачи останутся на месте.",
    okLabel: "Очистить",
    onConfirm: () => {
      state.history = [];
      saveHistory();
      render();
      announce("История очищена");
      showToast("История очищена");
    }
  });
});

els.menuBtn.addEventListener("click", () => {
  if (els.sidebar.classList.contains("is-open")) closeDrawer();
  else openDrawer();
});

els.drawerClose.addEventListener("click", closeDrawer);
els.scrim.addEventListener("click", closeDrawer);

els.moreBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleMenu();
});

els.moreMenu.addEventListener("click", (event) => event.stopPropagation());

document.getElementById("clearDoneSide").addEventListener("click", openClearDone);
document.getElementById("miClearDone").addEventListener("click", () => {
  closeMenu();
  openClearDone();
});

document.getElementById("miHistory").addEventListener("click", () => {
  closeMenu();
  setMode("history");
});

document.getElementById("miReset").addEventListener("click", () => {
  closeMenu();
  dialogOpen({
    title: "Сбросить список?",
    text: "Все ваши задачи и история действий будут заменены демонстрационным набором.",
    okLabel: "Сбросить",
    onConfirm: () => {
      state.tasks = seedTasks();
      state.history = seedHistory();
      state.mode = "tasks";
      state.filter = "all";
      state.flaggedOnly = false;
      state.query = "";
      state.editingId = null;
      els.search.value = "";
      saveTasks();
      saveHistory();
      render();
      announce("Список сброшен");
    }
  });
});

els.dialogOk.addEventListener("click", () => {
  const action = dialogAction;
  dialogAction = null;
  els.dialog.close();
  if (action) action();
});

els.dialogCancel.addEventListener("click", () => {
  dialogAction = null;
  els.dialog.close();
});

els.dialog.addEventListener("click", (event) => {
  if (event.target === els.dialog) {
    dialogAction = null;
    els.dialog.close();
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest("#moreMenu") && !event.target.closest("#moreBtn")) closeMenu();
});

document.addEventListener("keydown", (event) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);

  if (event.key === "Escape") {
    closeMenu();
    closeDrawer();
    if (state.editingId) {
      state.editingId = null;
      render();
    }
  }

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (state.mode !== "tasks") setMode("tasks");
    els.search.focus();
    els.search.select();
    return;
  }

  if (!typing && !event.metaKey && !event.ctrlKey && !event.altKey && event.key.toLowerCase() === "n") {
    event.preventDefault();
    if (state.mode !== "tasks") setMode("tasks");
    els.input.focus();
  }
});

loadState();
els.timeInput.value = nowTime();
render();
closeDrawer();
