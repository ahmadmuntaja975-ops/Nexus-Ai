
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const toast = (message) => {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(window.__nexusToastTimer);
  window.__nexusToastTimer = setTimeout(
    () => el.classList.remove("show"), 2600
  );
};

// ===============================
// NAVIGATION
// ===============================

function showPage(page) {
  $$(".page-view").forEach(el =>
    el.classList.toggle("active", el.id === `page-${page}`)
  );

  $$(".nav-link[data-page]").forEach(el =>
    el.classList.toggle("active", el.dataset.page === page)
  );

  const nav = $(`.nav-link[data-page="${page}"]`);
  $("#breadcrumbPage").textContent = nav?.innerText.trim() || page;
  $("#sidebar").classList.remove("open");
}

$$(".nav-link[data-page]").forEach(btn =>
  btn.addEventListener("click", () => showPage(btn.dataset.page))
);

$$("[data-go]").forEach(btn =>
  btn.addEventListener("click", () => showPage(btn.dataset.go))
);

$("#menuToggle")?.addEventListener("click", () =>
  $("#sidebar").classList.toggle("open")
);

// ===============================
// THEME
// ===============================

function toggleTheme() {
  const light = document.body.classList.toggle("light-theme");

  if (light) {
    document.documentElement.style.setProperty("--bg", "#f4f2fa");
    document.documentElement.style.setProperty("--panel", "#ffffff");
    document.documentElement.style.setProperty("--panel2", "#f1eef8");
    document.documentElement.style.setProperty("--text", "#211d2e");
    document.documentElement.style.setProperty("--muted", "#716b80");
    document.documentElement.style.setProperty("--line", "#ded9e9");
    localStorage.setItem("nexus_theme", "light");
  } else {
    ["--bg", "--panel", "--panel2", "--text", "--muted", "--line"]
      .forEach(v => document.documentElement.style.removeProperty(v));

    localStorage.setItem("nexus_theme", "dark");
  }
}

$("#themeToggle")?.addEventListener("click", toggleTheme);
$("#settingsTheme")?.addEventListener("click", toggleTheme);

// ===============================
// DATABASE AND STATE
// ===============================

const noteModal = $("#noteModal");
const db = window.nexusSupabase;

let notes = [];
let docs = [];
let chats = [];
let current = null;
let busy = false;
let studyCount = 0;
let filter = 0;

const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  n.textContent = text || "";
  if (cls) n.className = cls;
  return n;
};

const action = (text, fn) => {
  const b = el("button", text, "secondary-button");
  b.type = "button";

  b.onclick = async () => {
    b.disabled = true;

    try {
      await fn();
    } catch (e) {
      toast(e.message);
    } finally {
      b.disabled = false;
    }
  };

  return b;
};

const check = r => {
  if (r.error) throw r.error;
  return r.data;
};

const uid = () => window.nexusUser.id;

// ===============================
// DASHBOARD STATISTICS
// ===============================

function stats() {
  const values = [
    docs.length,
    chats.length,
    studyCount,
    notes.length
  ];

  $$(".stat-number").forEach((n, i) => {
    n.textContent = values[i];
  });

  $("#documentCount").textContent = docs.length;
  $("#notesCount").textContent = notes.length + " notes";
  $(".filter-tab span").textContent = docs.length;

  $(".storage-value").textContent =
    (docs.reduce((a, d) => a + d.size, 0) / 1048576)
      .toFixed(2) + " MB";

  $(".storage-track span").style.width = "0%";

  const recent = $(".recent-list");
  recent.replaceChildren();

  [
    ...docs.map(d => ({
      ...d,
      title: d.name,
      page: "documents"
    })),
    ...notes.map(n => ({
      ...n,
      page: "notes"
    }))
  ]
    .sort((a, b) =>
      String(b.created_at).localeCompare(String(a.created_at))
    )
    .slice(0, 3)
    .forEach(x =>
      recent.append(action(x.title, () => showPage(x.page)))
    );

  if (!recent.children.length) {
    recent.append(el("p", "Your workspace is empty."));
  }
}

// ===============================
// PERSONAL NOTES
// ===============================

let editing = null;

function openNote(n = null) {
  editing = n;

  $("#noteTitle").value = n?.title || "";
  $("#noteBody").value = n?.content || "";

  noteModal.classList.add("open");
}

$("#addNote").onclick = () => openNote();

$("#closeNote").onclick = () =>
  noteModal.classList.remove("open");

noteModal.onclick = e => {
  if (e.target === noteModal) {
    noteModal.classList.remove("open");
  }
};

function renderNotes() {
  const grid = $("#notesGrid");
  grid.replaceChildren();

  for (const n of notes) {
    const search = $("#noteSearch").value.toLowerCase();

    if (!(n.title + " " + n.content)
      .toLowerCase().includes(search)) {
      continue;
    }

    const c = el("article", "", "note-card");

    c.append(
      el("h3", n.title),
      el("p", n.content),

      action("Edit", () => openNote(n)),

      action("Delete", async () => {
        if (confirm("Delete note?")) {
          check(
            await db.from("notes")
              .delete()
              .eq("id", n.id)
              .eq("user_id", uid())
          );

          await load();
        }
      })
    );

    grid.append(c);
  }

  stats();
}

$("#noteForm").onsubmit = async e => {
  e.preventDefault();

  const b = e.target.querySelector("button[type=submit]");
  b.disabled = true;

  try {
    const row = {
      title: $("#noteTitle").value.trim(),
      content: $("#noteBody").value.trim(),
      user_id: uid()
    };

    if (!row.title || !row.content) return;

    check(
      await (
        editing
          ? db.from("notes")
              .update(row)
              .eq("id", editing.id)
              .eq("user_id", uid())
          : db.from("notes").insert(row)
      )
    );

    noteModal.classList.remove("open");

    await load();

    toast("Note saved");

  } catch (e) {
    toast(e.message);
  } finally {
    b.disabled = false;
  }
};

$("#noteSearch").oninput = renderNotes;

// ===============================
// DOCUMENT MANAGEMENT
// ===============================

function renderDocs() {
  const grid = $("#documentGrid");
  grid.replaceChildren();

  for (const d of docs) {

    if (filter === 1 &&
        !d.name.toLowerCase().endsWith(".pdf")) {
      continue;
    }

    if (filter === 2 &&
        Date.now() - Date.parse(d.created_at) > 604800000) {
      continue;
    }

    if (!d.name.toLowerCase().includes(
      $("#documentSearch").value.toLowerCase()
    )) {
      continue;
    }

    const c = el("article", "", "document-card");

    c.append(
      el(
        "span",
        d.name.split(".").pop().toUpperCase(),
        "file-icon large"
      ),

      el("h3", d.name),

      el("p", (d.size / 1024).toFixed(1) + " KB"),

      action("Download", async () => {
        const data = check(
          await db.storage
            .from("nexus-documents")
            .download(d.path)
        );

        const url = URL.createObjectURL(data);
        const a = el("a");

        a.href = url;
        a.download = d.name;
        a.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }),

      action("Delete", async () => {
        if (!confirm("Delete document?")) return;

        check(
          await db.storage
            .from("nexus-documents")
            .remove([d.path])
        );

        check(
          await db.from("nexus_documents")
            .delete()
            .eq("id", d.id)
            .eq("user_id", uid())
        );

        await load();
      })
    );

    grid.append(c);
  }

  stats();
}

$("#documentSearch").oninput = renderDocs;

$$(".filter-tab").forEach((b, i) => {
  b.onclick = () => {
    filter = i;

    $$(".filter-tab").forEach((x, j) =>
      x.classList.toggle("active", i === j)
    );

    renderDocs();
  };
});

// ===============================
// CLOUD FILE UPLOAD
// ===============================

async function upload(files) {
  for (const f of files) {
    try {

      if (!/\.(pdf|docx?|txt)$/i.test(f.name) ||
          f.size > 10485760) {
        throw Error("Unsupported file or over 10 MB");
      }

      const path = uid() + "/" + crypto.randomUUID();

      check(
        await db.storage
          .from("nexus-documents")
          .upload(path, f)
      );

      const r = await db.from("nexus_documents").insert({
        user_id: uid(),
        name: f.name,
        path,
        size: f.size
      });

      if (r.error) {
        await db.storage
          .from("nexus-documents")
          .remove([path]);

        throw r.error;
      }

      toast("Uploaded " + f.name);

    } catch (e) {
      toast(e.message);
    }
  }

  await load();
}

$("#fileInput").multiple = true;

$("#fileInput").onchange = e => {
  upload([...e.target.files])
    .catch(e => toast(e.message));

  e.target.value = "";
};

for (const id of ["#browseFiles", "#uploadTrigger"]) {
  $(id).onclick = () => $("#fileInput").click();
}

$("#dropZone").ondragover = e => e.preventDefault();

$("#dropZone").ondrop = e => {
  e.preventDefault();

  upload([...e.dataTransfer.files])
    .catch(e => toast(e.message));
};

// ===============================
// AI CHAT HISTORY
// ===============================

function renderChat() {
  const box = $("#chatMessages");

  box.replaceChildren();

  for (const m of current?.messages || []) {
    box.append(
      el("div", m.content, "message " + m.role)
    );
  }

  $(".chat-welcome").hidden = !!current?.messages.length;

  const history = $(".chat-history");

  history.querySelectorAll(".history-item")
    .forEach(x => x.remove());

  for (const c of chats) {
    const b = action(c.title, () => {
      if (!busy) {
        current = c;
        renderChat();
      }
    });

    b.className = "history-item";
    history.append(b);
  }

  stats();
}

$("#newChat").onclick = () => {
  if (!busy) {
    current = null;
    renderChat();
  }
};

$(".history-title button").onclick =
  $("#newChat").onclick;

// ===============================
// REAL GEMINI AI CONNECTION
// ===============================

$("#chatForm").onsubmit = async e => {
  e.preventDefault();

  const input = $("#chatInput");
  const content = input.value.trim();

  if (!content || busy) return;

  busy = true;

  const b = e.target.querySelector("button");
  b.disabled = true;

  try {

    const messages = [
      ...(current?.messages || []),
      {
        role: "user",
        content
      }
    ];

    const result = check(
      await db.functions.invoke("Nexus-Ai", {
        body: {
          messages
        }
      })
    );

    if (!result?.reply) {
      throw Error("No AI reply received");
    }

    messages.push({
      role: "assistant",
      content: result.reply
    });

    const row = {
      user_id: uid(),
      title: current?.title || content.slice(0, 60),
      messages
    };

    current = check(
      await (
        current
          ? db.from("nexus_chats")
              .update(row)
              .eq("id", current.id)
              .eq("user_id", uid())
          : db.from("nexus_chats").insert(row)
      )
        .select()
        .single()
    );

    input.value = "";

    await load();

    renderChat();

  } catch (e) {

    toast("AI request failed: " + e.message);

  } finally {

    busy = false;
    b.disabled = false;

  }
};

// ===============================
// AI SUGGESTIONS
// ===============================

$$("[data-prompt]").forEach(b => {
  b.onclick = () => {
    $("#chatInput").value = b.dataset.prompt;
    $("#chatInput").focus();
  };
});

// ===============================
// STUDY STUDIO
// ===============================

$$(".study-action").forEach(b => {
  b.onclick = () => {
    showPage("chat");

    $("#chatInput").value =
      "Create a " + b.dataset.tool + " with answers about: ";

    $("#chatInput").focus();
  };
});

// ===============================
// GLOBAL SEARCH
// ===============================

$("#globalSearch").onkeydown = e => {
  if (e.key === "Enter") {
    showPage("documents");

    $("#documentSearch").value = e.target.value;

    renderDocs();
  }
};

document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "k") {
    e.preventDefault();
    $("#globalSearch").focus();
  }

  if (e.key === "Escape") {
    noteModal.classList.remove("open");
  }
});

// ===============================
// LOAD USER WORKSPACE
// ===============================

async function load() {
  const results = await Promise.all([

    db.from("notes")
      .select("*")
      .eq("user_id", uid())
      .order("created_at", { ascending: false }),

    db.from("nexus_documents")
      .select("*")
      .eq("user_id", uid())
      .order("created_at", { ascending: false }),

    db.from("nexus_chats")
      .select("*")
      .eq("user_id", uid())
      .order("created_at", { ascending: false })

  ]);

  notes = check(results[0]);
  docs = check(results[1]);
  chats = check(results[2]);

  renderNotes();
  renderDocs();
  renderChat();
}

// ===============================
// APPLICATION INITIALIZATION
// ===============================

window.addEventListener("nexus-auth-ready", () => {
  load().catch(e =>
    toast("Database setup required: " + e.message)
  );
});

$(".notification-button").onclick = () =>
  toast("No new notifications");

if (localStorage.getItem("nexus_theme") === "light") {
  toggleTheme();
} 

// ===============================
// END OF NEXUS AI SCRIPT
// ===============================
