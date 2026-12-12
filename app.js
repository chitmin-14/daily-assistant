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

function switchTab(tabName) {
  const normalized = (tabName || "translate").toLowerCase().trim();
  activeTab = normalized;
  localStorage.setItem(STORAGE_KEYS.activeTab, normalized);

  const tabButtons = document.querySelectorAll("[data-tab], .tab-btn");
  tabButtons.forEach((btn) => {
    const target = (btn.getAttribute("data-tab") || btn.textContent || "").trim().toLowerCase();
    const isMatch = target === normalized || target.includes(normalized);
    btn.classList.toggle("active", isMatch);
    btn.setAttribute("aria-selected", String(isMatch));
  });

  const panels = document.querySelectorAll("[data-tab-panel], .tab-panel");
  panels.forEach((panel) => {
    const rawName = (panel.getAttribute("data-tab-panel") || panel.id || "").toLowerCase();
    const panelName = rawName.replace("-panel", "").replace("panel-", "").replace("tab-", "").trim();
    const shouldShow = panelName === normalized;
    panel.hidden = !shouldShow;
    panel.style.setProperty("display", shouldShow ? "block" : "none", "important");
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

function extractJsonObject(rawText) {
  if (!rawText) return null;
  const cleaned = rawText.replace(/```json|```/gi, "").trim();
  const startIdx = cleaned.indexOf("{");
  const endIdx = cleaned.lastIndexOf("}");
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) return null;
  try {
    return JSON.parse(cleaned.slice(startIdx, endIdx + 1));
  } catch (err) {
    console.warn("JSON parse failed:", err, cleaned);
    return null;
  }
}

async function callGemini(promptText) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("Gemini API Key ထည့်ပေးရန် လိုအပ်ပါသည်။");
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }]
      })
    }
  );

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gemini API Error (${response.status}): ${errBody}`);
  }

  const data = await response.json();
  return (data?.candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
}

async function runTranslation(inputText) {
  const outputEl = document.getElementById("translateOutput") || document.getElementById("translationResult");
  const prompt = `Translate and explain clearly for a technical reader:
1) Direct Burmese Translation
2) Key Vocabulary / Technical Terms explanation
3) One practical example sentence

English Text: "${inputText}"`;

  const result = await callGemini(prompt);
  if (outputEl) {
    outputEl.textContent = result;
  }
  switchTab("translate");
  return result;
}

async function routeVoiceCommand(spokenText) {
  const voiceStatus = document.getElementById("voiceStatus");
  const routerPrompt = `Classify the user's voice command into one of three categories: "finance", "tasks", or "translate".
Return ONLY a single valid JSON object (no markdown fences) in this format:
{
  "category": "finance" | "tasks" | "translate",
  "finance": { "title": "", "amount": 0, "type": "expense", "category": "General" },
  "task": { "title": "", "due": "" },
  "text": ""
}

User command: "${spokenText}"`;

  if (voiceStatus) voiceStatus.textContent = "AI ဖြင့် ခွဲခြားနေပါသည်...";

  const aiText = await callGemini(routerPrompt);
  const parsed = extractJsonObject(aiText);

  if (!parsed || !parsed.category) {
    await runTranslation(spokenText);
    if (voiceStatus) voiceStatus.textContent = "Translate ထဲသို့ ထည့်သွင်းပြီးပါပြီ။";
    return;
  }

  const category = String(parsed.category).toLowerCase().trim();
  if (category === "finance") {
    const fin = parsed.finance || {};
    addFinanceRecord({
      title: fin.title || spokenText,
      amount: fin.amount ?? 0,
      type: fin.type || "expense",
      category: fin.category || "General"
    });
    switchTab("finance");
    if (voiceStatus) voiceStatus.textContent = "Finance ထဲသို့ ထည့်သွင်းပြီးပါပြီ။";
  } else if (category === "tasks" || category === "task") {
    const tsk = parsed.task || {};
    addTaskRecord({
      title: tsk.title || spokenText,
      due: tsk.due || ""
    });
    switchTab("tasks");
    if (voiceStatus) voiceStatus.textContent = "Tasks ထဲသို့ ထည့်သွင်းပြီးပါပြီ။";
  } else {
    await runTranslation(parsed.text || spokenText);
    if (voiceStatus) voiceStatus.textContent = "Translate ထဲသို့ ထည့်သွင်းပြီးပါပြီ။";
  }
}

function bindTranslateButton() {
  const translateBtn = document.getElementById("translateBtn");
  const translateInput = document.getElementById("translateInput") || document.getElementById("englishInput");
  if (!translateBtn || !translateInput) return;

  translateBtn.addEventListener("click", async () => {
    const text = translateInput.value.trim();
    if (!text) return;
    try {
      translateBtn.disabled = true;
      await runTranslation(text);
    } catch (err) {
      alert(err.message || "Translation failed.");
    } finally {
      translateBtn.disabled = false;
    }
  });
}

function initVoiceAssistant() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const voiceBtn = document.getElementById("voiceBtn");
  const voiceStatus = document.getElementById("voiceStatus");
  const voiceLang = document.getElementById("voiceLang");
  const transcriptBox = document.getElementById("transcriptBox");

  if (!voiceBtn) return;

  if (!SpeechRec) {
    if (voiceStatus) voiceStatus.textContent = "ဤ Browser တွင် Voice API မပံ့ပိုးပါ။";
    return;
  }

  const recognition = new SpeechRec();
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  voiceBtn.addEventListener("click", () => {
    try {
      recognition.lang = (voiceLang && voiceLang.value) || "en-US";
      if (voiceStatus) voiceStatus.textContent = "နားထောင်နေပါသည်... စကားပြောပါ။";
      recognition.start();
    } catch (err) {
      if (voiceStatus) voiceStatus.textContent = `Voice စတင်မရပါ: ${err.message}`;
    }
  });

  recognition.onresult = async (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || "";
    if (transcriptBox) transcriptBox.textContent = transcript;
    if (!transcript.trim()) return;

    try {
      await routeVoiceCommand(transcript.trim());
    } catch (err) {
      if (voiceStatus) voiceStatus.textContent = err.message || "Command Error";
    }
  };

  recognition.onerror = (event) => {
    if (voiceStatus) voiceStatus.textContent = `Voice Error: ${event.error}`;
  };
}

document.addEventListener("DOMContentLoaded", () => {
  initApiKeyField();
  bindTabEvents();
  bindManualForms();
  bindTranslateButton();
  renderFinance();
  renderTasks();
  initVoiceAssistant();
});
