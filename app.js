(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const KEYS = { chats: "phoenix.chats.v2", api: "phoenix.apiBase.v2", token: "phoenix.apiToken.session" };
  const state = { chats: [], activeId: null, apiBase: localStorage.getItem(KEYS.api) || "", token: sessionStorage.getItem(KEYS.token) || "", busy: false, toastTimer: null };

  function uid() { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`; }
  function loadChats() {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEYS.chats) || "[]");
      state.chats = Array.isArray(parsed) ? parsed.slice(0, 30) : [];
    } catch { state.chats = []; }
  }
  function saveChats() {
    try { localStorage.setItem(KEYS.chats, JSON.stringify(state.chats.slice(0, 30))); }
    catch { showToast("ذخیرهٔ محلی در مرورگر در دسترس نیست."); }
  }
  function currentChat() { return state.chats.find(c => c.id === state.activeId) || null; }
  function createChat() {
    const chat = { id: uid(), title: "گفت‌وگوی جدید", messages: [], updatedAt: Date.now() };
    state.chats.unshift(chat); state.activeId = chat.id; saveChats(); renderAll(); $("messageInput").focus();
  }
  function ensureChat() { if (!currentChat()) createChat(); return currentChat(); }
  function titleFrom(text) { const clean = text.replace(/\s+/g, " ").trim(); return clean.length > 31 ? clean.slice(0, 31) + "…" : (clean || "گفت‌وگوی جدید"); }
  function showToast(message) {
    const toast = $("toast"); toast.textContent = message; toast.classList.add("show");
    clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }
  function setStatus(kind, text) {
    $("headerDot").className = `status-dot ${kind}`;
    $("sidebarDot").className = `status-dot ${kind}`;
    $("connectionText").textContent = text;
    $("sidebarEngineText").textContent = text;
    $("connectionPill").title = text;
  }
  function renderHistory() {
    const holder = $("chatList"); holder.replaceChildren();
    if (!state.chats.length) {
      const empty = document.createElement("div"); empty.className = "history-item"; empty.textContent = "هنوز گفت‌وگویی نداری"; empty.style.opacity = ".55"; holder.append(empty); return;
    }
    state.chats.forEach(chat => {
      const button = document.createElement("button"); button.className = "history-item" + (chat.id === state.activeId ? " active" : "");
      button.textContent = chat.title || "گفت‌وگوی جدید"; button.title = button.textContent;
      button.addEventListener("click", () => { state.activeId = chat.id; renderAll(); closeSidebar(); });
      holder.append(button);
    });
  }
  function makeMessageNode(message, index) {
    const row = document.createElement("article"); row.className = `message ${message.role === "user" ? "user" : "assistant"}${message.error ? " error" : ""}`;
    const avatar = document.createElement("div"); avatar.className = "avatar"; avatar.textContent = message.role === "user" ? "ش" : "✦";
    const content = document.createElement("div"); content.className = "message-content";
    const meta = document.createElement("div"); meta.className = "message-meta"; meta.textContent = message.role === "user" ? "شما" : "Phoenix";
    const bubble = document.createElement("div"); bubble.className = "bubble"; bubble.textContent = message.content;
    content.append(meta, bubble);
    if (message.role === "assistant" && !message.error) {
      const actions = document.createElement("div"); actions.className = "message-actions";
      const copy = document.createElement("button"); copy.type = "button"; copy.textContent = "کپی پاسخ";
      copy.addEventListener("click", async () => { try { await navigator.clipboard.writeText(message.content); showToast("پاسخ کپی شد."); } catch { showToast("کپی در این مرورگر در دسترس نیست."); } });
      actions.append(copy); content.append(actions);
    }
    row.append(avatar, content); return row;
  }
  function renderMessages() {
    const list = $("messageList"); list.replaceChildren();
    const chat = currentChat();
    const hasMessages = Boolean(chat && chat.messages.length);
    $("welcome").hidden = hasMessages;
    list.hidden = !hasMessages;
    $("pageTitle").textContent = hasMessages ? (chat.title || "گفت‌وگو") : "دستیار هوشمند Phoenix";
    if (!hasMessages) return;
    chat.messages.forEach((m, i) => list.append(makeMessageNode(m, i)));
    if (state.busy) {
      const row = document.createElement("article"); row.className = "message assistant";
      const avatar = document.createElement("div"); avatar.className = "avatar"; avatar.textContent = "✦";
      const content = document.createElement("div"); content.className = "message-content";
      const meta = document.createElement("div"); meta.className = "message-meta"; meta.textContent = "Phoenix در حال پاسخ‌گویی…";
      const bubble = document.createElement("div"); bubble.className = "bubble";
      const typing = document.createElement("span"); typing.className = "typing";
      for (let i=0;i<3;i++) typing.append(document.createElement("i"));
      bubble.append(typing); content.append(meta,bubble); row.append(avatar,content); list.append(row);
    }
    requestAnimationFrame(() => $("conversation").scrollTop = $("conversation").scrollHeight);
  }
  function renderAll() { renderHistory(); renderMessages(); }
  function closeSidebar() { $("sidebar").classList.remove("open"); }
  function openSettings() {
    $("apiUrl").value = state.apiBase;
    $("apiKey").value = state.token;
    $("settingsResult").innerHTML = "";
    const dot = document.createElement("span"); dot.className = "status-dot " + (state.apiBase ? "warning" : "offline");
    const text = document.createElement("span"); text.textContent = state.apiBase ? "برای بررسی اتصال، «آزمایش اتصال» را بزن." : "هنوز اتصالی تنظیم نشده است.";
    $("settingsResult").append(dot, text);
    $("settingsModal").hidden = false;
    $("apiUrl").focus();
  }
  function closeSettings() { $("settingsModal").hidden = true; }
  function normalizeBase(value) {
    const raw = value.trim().replace(/\/+$/, "");
    if (!raw) return "";
    const url = new URL(raw);
    if (!["https:", "http:"].includes(url.protocol)) throw new Error("آدرس باید با HTTP یا HTTPS شروع شود.");
    if (url.protocol === "http:" && location.protocol === "https:" && !["localhost","127.0.0.1"].includes(url.hostname)) {
      throw new Error("مرورگر اتصال ناامن HTTP از صفحهٔ HTTPS را مسدود می‌کند؛ از HTTPS استفاده کن.");
    }
    return raw;
  }
  async function checkHealth(base, token) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${base}/health`, { method: "GET", headers, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`خطای سرور: ${response.status}`);
    return await response.json();
  }
  async function testConnection() {
    let base;
    try { base = normalizeBase($("apiUrl").value); if (!base) throw new Error("ابتدا آدرس API را وارد کن."); }
    catch (e) { settingsMessage(e.message, "offline"); return; }
    settingsMessage("در حال بررسی ارتباط با Phoenix…", "warning");
    try {
      const data = await checkHealth(base, $("apiKey").value.trim());
      if (data.model_loaded) settingsMessage("API در دسترس است و checkpoint مدل بارگذاری شده.", "online");
      else settingsMessage("API در دسترس است، اما هنوز checkpoint آموزش‌دیده بارگذاری نشده.", "warning");
    } catch (e) {
      settingsMessage(`اتصال برقرار نشد: ${e.message}. تنظیمات CORS و آدرس سرور را بررسی کن.`, "offline");
    }
  }
  function settingsMessage(message, kind) {
    const holder = $("settingsResult"); holder.replaceChildren();
    const dot = document.createElement("span"); dot.className = `status-dot ${kind}`;
    const text = document.createElement("span"); text.textContent = message;
    holder.append(dot, text);
  }
  async function refreshHealth() {
    if (!state.apiBase) { setStatus("offline", "موتور متصل نیست"); return; }
    try {
      const data = await checkHealth(state.apiBase, state.token);
      if (data.model_loaded) setStatus("online", "مدل بارگذاری شده");
      else setStatus("warning", "API فعال؛ مدل بارگذاری نشده");
    } catch { setStatus("offline", "اتصال به موتور برقرار نیست"); }
  }
  function saveConnection() {
    try { state.apiBase = normalizeBase($("apiUrl").value); }
    catch (e) { settingsMessage(e.message, "offline"); return; }
    state.token = $("apiKey").value.trim();
    if (state.apiBase) localStorage.setItem(KEYS.api, state.apiBase); else localStorage.removeItem(KEYS.api);
    if (state.token) sessionStorage.setItem(KEYS.token, state.token); else sessionStorage.removeItem(KEYS.token);
    closeSettings(); refreshHealth(); showToast("تنظیمات اتصال ذخیره شد.");
  }
  async function sendMessage(raw) {
    const text = raw.trim();
    if (!text || state.busy) return;
    if (!state.apiBase) { openSettings(); showToast("ابتدا آدرس API موتور Phoenix را تنظیم کن."); return; }
    const chat = ensureChat();
    chat.messages.push({ role: "user", content: text });
    if (chat.messages.filter(m => m.role === "user").length === 1) chat.title = titleFrom(text);
    chat.updatedAt = Date.now(); saveChats();
    $("messageInput").value = ""; resizeInput(); state.busy = true; $("sendButton").disabled = true; renderAll();
    try {
      const headers = { "Content-Type": "application/json" };
      if (state.token) headers.Authorization = `Bearer ${state.token}`;
      const response = await fetch(`${state.apiBase}/chat`, {
        method: "POST", headers,
        body: JSON.stringify({ message: text, max_new_tokens: 768 }),
        signal: AbortSignal.timeout(90000)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = typeof data.detail === "string" ? data.detail : `خطای سرور ${response.status}`;
        throw new Error(detail);
      }
      const answer = typeof data.response === "string" ? data.response.trim() : "";
      if (!answer) throw new Error("سرور پاسخ متنی معتبری برنگرداند.");
      chat.messages.push({ role: "assistant", content: answer });
    } catch (e) {
      chat.messages.push({ role: "assistant", error: true, content: `اتصال یا تولید پاسخ با خطا روبه‌رو شد: ${e.message}\n\nوضعیت API و بارگذاری مدل را در تنظیمات بررسی کن.` });
    } finally {
      state.busy = false; chat.updatedAt = Date.now(); saveChats(); renderAll(); $("sendButton").disabled = !$("messageInput").value.trim();
      refreshHealth();
    }
  }
  function resizeInput() {
    const input = $("messageInput"); input.style.height = "auto"; input.style.height = `${Math.min(input.scrollHeight,150)}px`;
    $("sendButton").disabled = !input.value.trim() || state.busy;
  }
  $("newChat").addEventListener("click", createChat);
  $("openSettings").addEventListener("click", openSettings);
  $("topSettings").addEventListener("click", openSettings);
  $("noticeSettings").addEventListener("click", openSettings);
  $("closeSettings").addEventListener("click", closeSettings);
  $("testConnection").addEventListener("click", testConnection);
  $("saveSettings").addEventListener("click", saveConnection);
  $("openSidebar").addEventListener("click", () => $("sidebar").classList.add("open"));
  $("closeSidebar").addEventListener("click", closeSidebar);
  $("messageInput").addEventListener("input", resizeInput);
  $("messageInput").addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (!$("sendButton").disabled) $("chatForm").requestSubmit(); }
  });
  $("chatForm").addEventListener("submit", e => { e.preventDefault(); sendMessage($("messageInput").value); });
  document.querySelectorAll("[data-prompt]").forEach(button => button.addEventListener("click", () => {
    $("messageInput").value = button.dataset.prompt; resizeInput(); $("messageInput").focus();
    if (window.matchMedia("(max-width: 560px)").matches) $("messageInput").scrollIntoView({ behavior: "smooth", block: "center" });
  }));
  $("settingsModal").addEventListener("click", e => { if (e.target === $("settingsModal")) closeSettings(); });
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); createChat(); }
    if (e.key === "Escape") { closeSettings(); closeSidebar(); }
  });

  loadChats();
  if (state.chats.length) state.activeId = state.chats[0].id;
  renderAll(); refreshHealth();
})();
