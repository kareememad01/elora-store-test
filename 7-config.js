// Store settings — basics only. Everything else comes from the Google Sheet.
// TEST COPY: points at the ELORA TEST sheet and renders two extra settings
// (announcement strip + InstaPay line) that the live store does not read yet.
window.STORE = {
  sheetCsvUrl: "https://docs.google.com/spreadsheets/d/1Ednx3QueEhAZR8HQCKr5LRJXeAW0A1_XtnteFj5R6fk/export?format=csv",
  name: "ELORA",
  tagline: "Made to Glow",
  whatsapp: "201013437247",
  instagram: "https://www.instagram.com/elorra_store",
  currency: "EGP",
  accent: "#623434",
  shipNote: "Shipping fee is confirmed when your order is placed, paid on delivery",
  vodafoneNumber: "01013437247",
  vodafoneName: "Lamia"
};

/* ---- TEST extras: announcement strip + InstaPay ---- */
(function () {
  var CSV = window.STORE.sheetCsvUrl;
  var cache = null;

  function parseCsv(text) {
    var rows = [], row = [], cur = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else { q = false; } }
        else { cur += ch; }
      } else if (ch === '"') { q = true; }
      else if (ch === ',') { row.push(cur); cur = ""; }
      else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ""; }
      else if (ch !== '\r') { cur += ch; }
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  function loadSettings() {
    if (cache) return Promise.resolve(cache);
    return fetch(CSV, { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (t) {
      t = String(t).replace(/^\uFEFF/, "");
      var rows = parseCsv(t);
      var head = rows.shift().map(function (h) { return String(h).trim().toLowerCase(); });
      var iType = head.indexOf("type"), iId = head.indexOf("id"), iVal = head.indexOf("value");
      if (iType < 0) iType = 0;
      if (iId < 0) iId = 1;
      var out = {};
      rows.forEach(function (r) {
        if (String(r[iType] || "").trim().toLowerCase() !== "setting") return;
        var k = String(r[iId] || "").trim().toLowerCase();
        if (!k) return;
        var v = iVal >= 0 ? String(r[iVal] || "").trim() : "";
        if (!v) {
          for (var j = r.length - 1; j > 1; j--) {
            if (String(r[j] || "").trim()) { v = String(r[j]).trim(); break; }
          }
        }
        out[k] = v;
      });
      cache = out;
      return out;
    });
  }

  function showAnnouncement(text) {
    if (!text) return;
    var el = document.getElementById("eloraAnnounce");
    if (!el) {
      el = document.createElement("div");
      el.id = "eloraAnnounce";
      el.style.cssText = "background:#623434;color:#fff;text-align:center;font:600 13px/1.6 system-ui,-apple-system,'Segoe UI',Arial,sans-serif;padding:9px 14px;letter-spacing:.2px";
      var app = document.getElementById("app");
      if (app && app.parentNode) app.parentNode.insertBefore(el, app);
      else document.body.insertBefore(el, document.body.firstChild);
    }
    el.textContent = text;
  }

  function injectInstaPay(number) {
    if (!number) return;
    var safe = String(number).replace(/[<>&"]/g, "");
    var nodes = document.querySelectorAll("#app .paybox, #app .trust");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.getAttribute("data-ip") === "1") continue;
      n.setAttribute("data-ip", "1");
      var box = document.createElement("div");
      box.innerHTML = "<b>InstaPay</b><span dir=\"ltr\">" + safe + "</span>";
      n.appendChild(box);
    }
  }

  function apply(s) {
    if (!s) return;
    showAnnouncement(s.announcement);
    injectInstaPay(s.instapay);
  }

  function boot() {
    loadSettings().then(apply).catch(function () {});
    var app = document.getElementById("app");
    if (app && window.MutationObserver) {
      var t = null;
      new MutationObserver(function () {
        clearTimeout(t);
        t = setTimeout(function () {
          loadSettings().then(function (s) { injectInstaPay(s.instapay); }).catch(function () {});
        }, 80);
      }).observe(app, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
