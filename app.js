// --- STATE MANAGEMENT ---
const STORAGE_KEYS = {
  API_KEY: "daily_app_gemini_key",
  FINANCE: "daily_app_finance",
  TASKS: "daily_app_tasks",
};

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEYS.FINANCE)) || [];
let tasks = JSON.parse(localStorage.getItem(STORAGE_KEYS.TASKS)) || [];

// --- TAB NAVIGATION ---
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));

    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

// --- 1. TRANSLATE MODULE (Gemini API) ---
const apiKeyInput = document.getElementById("apiKeyInput");
apiKeyInput.value = localStorage.getItem(STORAGE_KEYS.API_KEY) || "";
apiKeyInput.addEventListener("change", () => {
  localStorage.setItem(STORAGE_KEYS.API_KEY, apiKeyInput.value.trim());
});

document.getElementById("translateBtn").addEventListener("click", async () => {
  const apiKey = apiKeyInput.value.trim();
  const text = document.getElementById("sourceText").value.trim();
  const resultBox = document.getElementById("translateResult");

  if (!apiKey) {
    resultBox.textContent = "ကျေးဇူးပြု၍ Gemini API Key အရင်ထည့်ပါ။";
    return;
  }
  if (!text) {
    resultBox.textContent = "ဘာသာပြန်လိုသော English စာသား ရိုက်ထည့်ပါ။";
    return;
  }

  resultBox.textContent = "ဘာသာပြန်နေပါသည်...";

  const prompt = `Translate the following English text into natural, clear Burmese. 
Also provide:
1) Direct Burmese Translation
2) Key Vocabulary / Technical Terms explanation (if any)
3) One practical example sentence

English Text: "${text}"`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();
    if (data.error) throw new Error(data.error.message);

    const output = data.candidates?.[0]?.content?.parts?.[0]?.text || "အဖြေမရရှိပါ။";
    resultBox.textContent = output;
  } catch (err) {
    resultBox.textContent = `Error: ${err.message}`;
  }
});

// --- 2. FINANCE MODULE ---
function saveAndRenderFinance() {
  localStorage.setItem(STORAGE_KEYS.FINANCE, JSON.stringify(transactions));

  let income = 0;
  let outcome = 0;
  const list = document.getElementById("financeList");
  list.innerHTML = "";

  transactions.forEach((tx, index) => {
    if (tx.type === "income") income += tx.amount;
    else outcome += tx.amount;

    const li = document.createElement("li");
    li.innerHTML = `
      <div>
        <strong>${tx.category}</strong> <small>(${tx.date})</small>
        <div style="font-size:0.82rem;color:#6b7280;">${tx.note || ""}</div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span style="font-weight:600;color:${tx.type === "income" ? "#059669" : "#dc2626"}">
          ${tx.type === "income" ? "+" : "-"}${tx.amount.toLocaleString()}
        </span>
        <button class="btn-small" onclick="deleteTransaction(${index})">ဖျက်</button>
      </div>
    `;
    list.appendChild(li);
  });

  document.getElementById("totalIncome").textContent = income.toLocaleString();
  document.getElementById("totalOutcome").textContent = outcome.toLocaleString();
  document.getElementById("netBalance").textContent = (income - outcome).toLocaleString();
}

document.getElementById("financeForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const type = document.getElementById("txType").value;
  const category = document.getElementById("txCategory").value.trim();
  const amount = Number(document.getElementById("txAmount").value);
  const note = document.getElementById("txNote").value.trim();

  transactions.unshift({
    id: Date.now(),
    date: new Date().toLocaleDateString("en-GB"),
    type,
    category,
    amount,
    note,
  });

  e.target.reset();
  saveAndRenderFinance();
});

window.deleteTransaction = (index) => {
  transactions.splice(index, 1);
  saveAndRenderFinance();
};

// --- 3. TASKS MODULE ---
function saveAndRenderTasks() {
  localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));

  const list = document.getElementById("taskList");
  list.innerHTML = "";
  let doneCount = 0;

  tasks.forEach((task, index) => {
    if (task.done) doneCount++;

    const li = document.createElement("li");
    li.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;">
        <input type="checkbox" ${task.done ? "checked" : ""} onchange="toggleTask(${index})" style="width:auto;" />
        <span class="${task.done ? "task-done" : ""}">
          ${task.title} <small style="color:#6b7280;">[${task.priority}]</small>
        </span>
      </div>
      <button class="btn-small" onclick="deleteTask(${index})">ဖျက်</button>
    `;
    list.appendChild(li);
  });

  document.getElementById("taskStats").textContent = `ပြီးစီး: ${doneCount} / ${tasks.length}`;
}

document.getElementById("taskForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const title = document.getElementById("taskTitle").value.trim();
  const priority = document.getElementById("taskPriority").value;

  tasks.unshift({
    id: Date.now(),
    title,
    priority,
    done: false,
  });

  e.target.reset();
  saveAndRenderTasks();
});

window.toggleTask = (index) => {
  tasks[index].done = !tasks[index].done;
  saveAndRenderTasks();
};

window.deleteTask = (index) => {
  tasks.splice(index, 1);
  saveAndRenderTasks();
};

// --- EXPORT JSON BACKUP ---
document.getElementById("exportBtn").addEventListener("click", () => {
  const backupData = {
    exportedAt: new Date().toISOString(),
    transactions,
    tasks,
  };
  const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `daily-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

// Initial Render
saveAndRenderFinance();
saveAndRenderTasks();
