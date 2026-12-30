(function () {
  "use strict";

  var PLAN = window.PLAN_DATA || [];
  var STORAGE_KEY = "ai-engineer-tracker-v1";
  var STATUSES = ["Not started", "In progress", "Done", "Skipped — reschedule"];
  var PHASE_COLORS = ["#eab308", "#2563eb", "#16a34a", "#ea580c", "#7c3aed", "#f97316", "#0891b2"];

  // ---------- state ----------
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === "object") ? parsed : {};
    } catch (e) { return {}; }
  }
  var state = loadState(); // { "2027-01-01": {status, note} }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function entryFor(date) {
    if (!state[date]) state[date] = { status: "Not started", note: "" };
    return state[date];
  }
  function statusOf(day) {
    var e = state[day.date];
    return (e && STATUSES.indexOf(e.status) >= 0) ? e.status : "Not started";
  }
  function isDone(day) { return statusOf(day) === "Done"; }

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function parseDate(iso) { var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function todayISO() {
    var t = new Date();
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate());
  }
  var TODAY = todayISO();
  var MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

  function phasesInOrder() {
    var seen = [], map = {};
    PLAN.forEach(function (d) { if (!map[d.phase]) { map[d.phase] = true; seen.push(d.phase); } });
    return seen;
  }
  function phaseShort(phase) {
    var m = phase.match(/Phase\s*\d+/);
    return m ? m[0] : phase;
  }
  function phaseSub(phase) {
    var parts = phase.split("—");
    return parts.length > 1 ? parts.slice(1).join("—").trim() : "";
  }

  // ---------- toast ----------
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  // ---------- stats ----------
  function computeStreak() {
    var doneDates = {};
    PLAN.forEach(function (d) { if (isDone(d)) doneDates[d.date] = true; });
    var dates = Object.keys(doneDates).sort();
    if (!dates.length) return 0;
    var streak = 0;
    var cur = parseDate(dates[dates.length - 1]);
    while (true) {
      var iso = cur.getFullYear() + "-" + ("0" + (cur.getMonth() + 1)).slice(-2) + "-" + ("0" + cur.getDate()).slice(-2);
      if (doneDates[iso]) { streak++; cur.setDate(cur.getDate() - 1); } else break;
    }
    return streak;
  }

  function currentPhase() {
    // first phase with unfinished days that has started, else last incomplete
    for (var i = 0; i < PLAN.length; i++) {
      if (!isDone(PLAN[i]) && (PLAN[i].date <= TODAY || i === 0)) {
        // find first not-done at/after today-ish: use first not-done overall if before start
        break;
      }
    }
    var firstUndone = null;
    for (var j = 0; j < PLAN.length; j++) { if (!isDone(PLAN[j])) { firstUndone = PLAN[j]; break; } }
    return firstUndone ? firstUndone.phase : (PLAN.length ? PLAN[PLAN.length - 1].phase : "");
  }

  function renderStats() {
    var total = PLAN.length;
    var done = PLAN.filter(isDone).length;
    var pct = total ? Math.round((done / total) * 100) : 0;

    document.getElementById("pctText").textContent = pct + "%";
    document.getElementById("pctSub").textContent = done + " / " + total + " days";
    var C = 326.7;
    var ring = document.getElementById("ringFg");
    ring.style.strokeDashoffset = String(C - (C * done) / Math.max(total, 1));
    ring.style.stroke = pct === 100 ? "#16a34a" : "#2563eb";

    document.getElementById("statDone").textContent = done;
    document.getElementById("statStreak").textContent = computeStreak();
    document.getElementById("statRemaining").textContent = total - done;
    document.getElementById("remainSub").textContent = done === total ? "all done 🎉" : "days to go";

    var cp = currentPhase();
    document.getElementById("statPhase").textContent = cp ? phaseShort(cp) : "—";
    document.getElementById("statPhaseSub").textContent = cp ? phaseSub(cp) : "";
    document.getElementById("phaseSummary").textContent = pct + "% overall · " + done + "/" + total + " days";

    // phase bars
    var wrap = document.getElementById("phaseBars");
    var html = "";
    phasesInOrder().forEach(function (phase, idx) {
      var days = PLAN.filter(function (d) { return d.phase === phase; });
      var dcount = days.filter(isDone).length;
      var p = days.length ? Math.round((dcount / days.length) * 100) : 0;
      html += '<div class="phase-row">' +
        '<span class="pname">' + esc(phaseShort(phase)) + " — " + esc(phaseSub(phase)) + "</span>" +
        '<span class="muted">' + dcount + "/" + days.length + " · " + p + "%</span>" +
        '<span class="bar"><span class="fill" style="width:' + p + "%;background:" + PHASE_COLORS[idx % PHASE_COLORS.length] + '"></span></span>' +
        "</div>";
    });
    wrap.innerHTML = html;
  }

  // ---------- today spotlight ----------
  function renderSpotlight() {
    var el = document.getElementById("todaySpotlight");
    var today = null, next = null;
    for (var i = 0; i < PLAN.length; i++) {
      var d = PLAN[i];
      if (d.date === TODAY) today = d;
      if (!next && d.date >= TODAY && !isDone(d)) next = d;
    }
    var target = today || next;
    if (!target) {
      var doneAll = PLAN.every(isDone);
      el.innerHTML = '<span class="kicker">Plan complete</span><br><strong>' +
        (doneAll ? "🎉 All 181 days done — congratulations, AI Engineer!" : "The plan window (Jan–Jun 2027) has passed. Review your completed days below, or reset to run it again.") +
        "</strong>";
      return;
    }
    var dt = parseDate(target.date);
    var label = target.date === TODAY ? "Today's mission" : (PLAN[0] && TODAY < PLAN[0].date ? "Plan starts soon" : "Next up");
    var when = DAYS[dt.getDay()] + " " + dt.getDate() + " " + MONTHS[dt.getMonth()] + " 2027";
    var startNote = "";
    if (TODAY < PLAN[0].date) {
      var diff = Math.round((parseDate(PLAN[0].date) - parseDate(TODAY)) / 86400000);
      startNote = " · starts in " + diff + " day" + (diff === 1 ? "" : "s");
    }
    el.innerHTML =
      '<span class="kicker">' + esc(label) + startNote + "</span><br>" +
      "<strong>" + esc(when) + " — " + esc(target.title) + "</strong><br>" +
      esc(target.learn) +
      '<br><button class="btn primary" type="button" data-goto="' + esc(target.date) + '">Go to this day ↓</button>';
    var btn = el.querySelector("[data-goto]");
    if (btn) btn.addEventListener("click", function () {
      var card = document.getElementById("day-" + target.date);
      if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  // ---------- filtering + rendering list ----------
  var view = "all";
  function matches(day) {
    var q = document.getElementById("searchInput").value.trim().toLowerCase();
    var phaseF = document.getElementById("phaseSelect").value;
    var statusF = document.getElementById("statusSelect").value;
    if (phaseF && day.phase !== phaseF) return false;
    if (statusF && statusOf(day) !== statusF) return false;
    if (q) {
      var hay = (day.title + " " + day.learn + " " + day.output + " " + day.week + " " + day.phase).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    if (view === "today") {
      if (!(day.date === TODAY || (day.date > TODAY && !isDone(day) && day === (PLAN.filter(function (x) { return x.date >= TODAY && !isDone(x); })[0] || {})))) return false;
    } else if (view === "overdue") {
      if (!(day.date < TODAY && !isDone(day))) return false;
    } else if (view === "done") {
      if (!isDone(day)) return false;
    } else if (view === "upcoming") {
      if (!(day.date > TODAY)) return false;
    }
    return true;
  }

  function dayCard(day) {
    var dt = parseDate(day.date);
    var st = statusOf(day);
    var e = state[day.date] || {};
    var classes = "day-card";
    if (st === "Done") classes += " is-done";
    if (day.date === TODAY) classes += " is-today";
    if (day.date < TODAY && st !== "Done") classes += " is-overdue";

    var badges = "";
    if (day.checkpoint) badges += '<span class="badge checkpoint">★ Checkpoint</span>';
    if (day.date === TODAY) badges += '<span class="badge today">Today</span>';
    else if (day.date < TODAY && st !== "Done") badges += '<span class="badge overdue">Overdue</span>';

    var opts = STATUSES.map(function (s) {
      return '<option value="' + esc(s) + '"' + (s === st ? " selected" : "") + ">" + esc(s) + "</option>";
    }).join("");

    return '<article class="' + classes + '" id="day-' + esc(day.date) + '" data-date="' + esc(day.date) + '">' +
      '<div class="datebox"><div><div class="d">' + dt.getDate() + '</div><div class="m">' + MONTHS[dt.getMonth()] + '</div><div class="w">' + DAYS[dt.getDay()] + " 2027</div></div>" +
      '<span class="mins">⏱ ' + esc(day.mins || "") + "</span></div>" +
      '<div class="day-main">' +
        '<div class="day-top"><h3 class="day-title">' + esc(day.title) + badges + "</h3></div>" +
        '<p class="task"><b>📖 Learn:</b> ' + esc(day.learn) + "</p>" +
        '<p class="task"><b>💻 Build:</b> ' + esc(day.output) + "</p>" +
        '<div class="day-foot">' +
          '<label class="sr" style="font-weight:650;font-size:13px">Status ' +
          '<select class="status-select" data-date="' + esc(day.date) + '" aria-label="Status for ' + esc(day.date) + '">' + opts + "</select></label>" +
          '<input class="note-input" data-date="' + esc(day.date) + '" type="text" placeholder="✍️ Note: what you built / where you got stuck…" value="' + esc(e.note || "") + '" aria-label="Note for ' + esc(day.date) + '" />' +
        "</div>" +
      "</div>" +
      '<div class="check"><input type="checkbox" class="done-check" data-date="' + esc(day.date) + '"' + (st === "Done" ? " checked" : "") + ' aria-label="Mark ' + esc(day.date) + ' done" /><small>Done</small></div>' +
      "</article>";
  }

  function renderList() {
    var list = document.getElementById("dayList");
    var filtered = PLAN.filter(matches);
    document.getElementById("resultCount").textContent = "Showing " + filtered.length + " of " + PLAN.length + " days";
    document.getElementById("emptyState").hidden = filtered.length !== 0;

    var html = "";
    var currentPhase = null, currentWeek = null;
    var weekDays = [], weekDone = 0;

    function flushWeek() {
      if (!weekDays.length) return;
      var open = weekDays.some(function (d) { return d.date === TODAY; }) || currentWeek === "Setup" || weekDone < weekDays.length;
      html += '<details class="week-group" ' + (open ? "open" : "") + "><summary>" + esc(currentWeek) +
        '<span class="week-meta">' + weekDone + "/" + weekDays.length + " done</span></summary>";
      html += weekDays.map(dayCard).join("");
      html += "</details>";
      weekDays = []; weekDone = 0;
    }

    filtered.forEach(function (day) {
      if (day.phase !== currentPhase) {
        flushWeek();
        currentPhase = day.phase; currentWeek = null;
        var pdays = PLAN.filter(function (d) { return d.phase === day.phase; });
        var pdone = pdays.filter(isDone).length;
        html += '<div class="phase-head"><h2>' + esc(day.phase) + '</h2><p>' + pdone + "/" + pdays.length + " days done</p></div>";
      }
      if (day.week !== currentWeek) {
        flushWeek();
        currentWeek = day.week;
      }
      weekDays.push(day);
      if (isDone(day)) weekDone++;
    });
    flushWeek();
    list.innerHTML = html;
  }

  function renderAll() { renderStats(); renderSpotlight(); renderList(); }

  // ---------- events ----------
  function setStatus(date, status, silent) {
    var e = entryFor(date);
    e.status = status;
    saveState();
    renderAll();
    if (!silent) {
      var day = PLAN.filter(function (d) { return d.date === date; })[0];
      if (status === "Done") toast("✅ Done! " + (day ? day.title : date));
      else if (status === "Skipped — reschedule") toast("↪️ Marked to reschedule — catch up on Sunday.");
    }
    // restore focus-ish: keep scroll position naturally (list re-renders in place)
  }

  document.getElementById("dayList").addEventListener("change", function (ev) {
    var t = ev.target;
    if (t.classList.contains("done-check")) {
      setStatus(t.getAttribute("data-date"), t.checked ? "Done" : "Not started");
    } else if (t.classList.contains("status-select")) {
      setStatus(t.getAttribute("data-date"), t.value);
    }
  });
  document.getElementById("dayList").addEventListener("input", function (ev) {
    var t = ev.target;
    if (t.classList.contains("note-input")) {
      var e = entryFor(t.getAttribute("data-date"));
      e.note = t.value;
      saveState(); // silent typing save, no re-render (would lose focus)
    }
  });

  ["searchInput", "phaseSelect", "statusSelect"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", renderList);
    document.getElementById(id).addEventListener("change", renderList);
  });

  document.querySelectorAll(".tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      document.querySelectorAll(".tab").forEach(function (x) { x.classList.remove("active"); });
      tab.classList.add("active");
      view = tab.getAttribute("data-view");
      renderList();
    });
  });

  document.getElementById("clearFilters").addEventListener("click", function () {
    document.getElementById("searchInput").value = "";
    document.getElementById("phaseSelect").value = "";
    document.getElementById("statusSelect").value = "";
    view = "all";
    document.querySelectorAll(".tab").forEach(function (x) { x.classList.toggle("active", x.getAttribute("data-view") === "all"); });
    renderList();
  });

  // export / import / reset
  document.getElementById("btnExport").addEventListener("click", function () {
    var payload = { app: "ai-engineer-2027-tracker", exportedAt: new Date().toISOString(), version: 1, state: state };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ai-engineer-tracker-backup.json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast("⬇ Backup downloaded — keep it safe!");
  });

  document.getElementById("importFile").addEventListener("change", function (ev) {
    var file = ev.target.files && ev.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result));
        var incoming = parsed.state || parsed;
        if (!incoming || typeof incoming !== "object") throw new Error("bad file");
        var validDates = {};
        PLAN.forEach(function (d) { validDates[d.date] = true; });
        Object.keys(incoming).forEach(function (k) {
          if (validDates[k] && incoming[k] && typeof incoming[k] === "object") {
            state[k] = {
              status: STATUSES.indexOf(incoming[k].status) >= 0 ? incoming[k].status : "Not started",
              note: String(incoming[k].note || "").slice(0, 500)
            };
          }
        });
        saveState(); renderAll();
        toast("⬆ Progress imported successfully!");
      } catch (e) { toast("⚠️ That file doesn't look like a tracker backup."); }
      ev.target.value = "";
    };
    reader.readAsText(file);
  });

  document.getElementById("btnReset").addEventListener("click", function () {
    if (confirm("Reset ALL progress and notes? This cannot be undone. (Export a backup first if unsure.)")) {
      state = {}; saveState(); renderAll(); toast("Reset done. Fresh start — Day 1 awaits! 💪");
    }
  });

  // ---------- init ----------
  (function initPhaseOptions() {
    var sel = document.getElementById("phaseSelect");
    phasesInOrder().forEach(function (p) {
      var o = document.createElement("option");
      o.value = p; o.textContent = p;
      sel.appendChild(o);
    });
  })();

  renderAll();
})();
