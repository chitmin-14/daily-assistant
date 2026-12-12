const STORAGE_KEYS = {
  apiKey: "daily_assistant_gemini_api_key",
  finance: "daily_assistant_finance_items",
  tasks: "daily_assistant_task_items",
  activeTab: "daily_assistant_active_tab"
};

let financeItems = loadJSON(STORAGE_KEYS.finance, []);
let taskItems = loadJSON(STORAGE_KEYS.tasks, []);
let activeTab = localStorage.getItem(STORAGE_KEYS.activeTab) || "translate";

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch (err) {
    console.warn("Failed to parse storage key:", key, err);
    return fallback;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.finance, JSON.stringify(financeItems));
  localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(taskItems));
  localStorage.setItem(STORAGE_KEYS.activeTab, activeTab);
}

function getApiKey() {
  const inputEl = document.getElementById("geminiApiKey") || document.getElementById("apiKeyInput");
  if (inputEl && inputEl.value.trim()) {
    const trimmed = inputEl.value.trim();
    localStorage.setItem(STORAGE_KEYS.apiKey, trimmed);
    return trimmed;
  }
  return (localStorage.getItem(STORAGE_KEYS.apiKey) || "").trim();
}

function initApiKeyField() {
  const inputEl = document.getElementById("geminiApiKey") || document.getElementById("apiKeyInput");
  if (!inputEl) return;
  const savedKey = localStorage.getItem(STORAGE_KEYS.apiKey);
  if (savedKey && !inputEl.value) {
    inputEl.value = savedKey;
  }
  inputEl.addEventListener("change", () => {
    localStorage.setItem(STORAGE_KEYS.apiKey, inputEl.value.trim());
  });
}

// ==========================================
// 1. Tab Switching (Translate / Finance / Tasks)
// ==========================================
function switchTab(tabName) {
  activeTab = tabName;
  localStorage.setItem(STORAGE_KEYS.activeTab, tabName);

  const tabButtons = document.querySelectorAll("[data-tab], .tab-btn");
  tabButtons.forEach((btn) => {
    const target = btn.getAttribute("data-tab") || btn.textContent.trim().toLowerCase();
    const isMatch = target === tabName.toLowerCase();
    btn.classList.toggle("active", isMatch);
    btn.setAttribute("aria-selected", String(isMatch));
  });

  const panels = document.querySelectorAll("[data-tab-panel], .tab-panel");
  panels.forEach((panel) => {
    const panelName = (panel.getAttribute("data-tab-panel") || panel.id.replace("-panel", "") || "").toLowerCase();
    const shouldShow = panelName === tabName.toLowerCase();
    panel.style.display = shouldShow ? "" : "none";
    panel.classList.toggle("active", shouldShow);
  });
}

function bindTabEvents() {
  const tabButtons = document.querySelectorAll("[data-tab], .tab-btn");
  tabButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      let tabName = (btn.getAttribute("data-tab") || "").trim().toLowerCase();
      if (!tabName) {
        const label = btn.textContent.trim().toLowerCase();
        if (label.includes("finance")) tabName = "finance";
        else if (label.includes("task")) tabName = "tasks";
        else tabName = "translate";
      }
      switchTab(tabName);
    });
  });

  switchTab(activeTab);
}

// ==========================================
// 2. Finance & Tasks Rendering + Helpers
// ==========================================
function addFinanceRecord(entry) {
  const amountNum = Number(entry.amount);
  const item = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    title: String(entry.title || entry.description || "Expense").trim(),
    amount: Number.isFinite(amountNum) ? amountNum : 0,
    type: entry.type === "income" ? "income" : "expense",
    category: String(entry.category || "General").trim(),
    date: entry.date || new Date().toISOString().slice(0, 10)
  };
  financeItems.unshift(item);
  saveState();
  renderFinance();
  return item;
}

function addTaskRecord(entry) {
  const item = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    title: String(entry.title || entry.task || "New Task").trim(),
    due: String(entry.due || entry.time || "").trim(),
    done: Boolean(entry.done),
    createdAt: new Date().toISOString().slice(0, 10)
  };
  taskItems.unshift(item);
  saveState();
  renderTasks();
  return item;
}

function renderFinance() {
  const listEl = document.getElementById("financeList");
  if (!listEl) return;
  listEl.innerHTML = "";
  financeItems.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = `${item.date} | ${item.title} (${item.category}): ${item.amount}`;
    listEl.appendChild(li);
  });
}

function renderTasks() {
  const listEl = document.getElementById("taskList") || document.getElementById("tasksList");
  if (!listEl) return;
  listEl.innerHTML = "";
  taskItems.forEach((item) => {
    const li = document.createElement("li");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = item.done;
    checkbox.addEventListener("change", () => {
      item.done = checkbox.checked;
      saveState();
    });
    const span = document.createElement("span");
    span.textContent = item.due ? ` ${item.title} (${item.due})` : ` ${item.title}`;
    li.appendChild(checkbox);
    li.appendChild(span);
    listEl.appendChild(li);
  });
}

function bindManualForms() {
  const financeForm = document.getElementById("financeForm");
  if (financeForm) {
    financeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const titleInput = document.getElementById("financeTitle");
      const amountInput = document.getElementById("financeAmount");
      const catInput = document.getElementById("financeCategory");
      if (!titleInput || !amountInput) return;
      addFinanceRecord({
        title: titleInput.value,
        amount: amountInput.value,
        category: catInput ? catInput.value : "General"
      });
      titleInput.value = "";
      amountInput.value = "";
    });
  }

  const taskForm = document.getElementById("taskForm");
  if (taskForm) {
    taskForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const taskInput = document.getElementById("taskInput") || document.getElementById("taskTitle");
      const dueInput = document.getElementById("taskDue");
      if (!taskInput || !taskInput.value.trim()) return;
      addTaskRecord({
        title: taskInput.value,
        due: dueInput ? dueInput.value : ""
      });
      taskInput.value = "";
      if (dueInput) dueInput.value = "";
    });
  }

  const exportBtn = document.getElementById("exportJsonBtn");
 if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      const payload = JSON.stringify({ finance: financeItems, tasks: taskItems }, null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "daily-assistant-backup.json";
      a.click();
      URL.revokeObjectURL(url);
    });
  }
}
document.addEventListener("DOMContentLoaded", () => {
  initApiKeyField();
  bindTabEvents();
  bindManualForms();
  renderFinance();
  renderTasks();
});
