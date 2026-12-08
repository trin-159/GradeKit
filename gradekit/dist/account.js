// GradeKit accounts: email sign-in (magic link) through Supabase, and saving the
// calculators' browser data to the signed-in account. Needs supabaseUrl and
// supabaseAnonKey in config.js; without them the page says accounts aren't open yet.
(function () {
  var cfg = window.GK_AUTH || {};
  var box = document.getElementById("auth");
  var $ = function (id) { return document.getElementById(id); };
  function show(id) { ["auth-off", "auth-out", "auth-in"].forEach(function (x) { $(x).hidden = x !== id; }); }
  function msg(el, text, kind) { el.textContent = text; el.className = "msg " + (kind || ""); }

  if (!cfg.url || !cfg.key || !window.supabase) { show("auth-off"); return; }
  var sb = window.supabase.createClient(cfg.url, cfg.key);

  // Which browser keys belong to GradeKit's calculators.
  function isOurs(k) { return /^gpa:/.test(k) || k === "final" || k === "weighted" || k === "rscore"; }
  function collect() {
    var out = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (isOurs(k)) { try { out[k] = JSON.parse(localStorage.getItem(k)); } catch (e) {} }
    }
    return out;
  }
  function count(data) { return Object.keys(data || {}).length; }

  async function render() {
    var res = await sb.auth.getSession();
    var session = res.data.session;
    if (!session) { show("auth-out"); return; }
    show("auth-in");
    $("auth-email").textContent = session.user.email;
    var row = await sb.from("saved_data").select("data, updated_at").eq("user_id", session.user.id).maybeSingle();
    if (row.error) { msg($("sync-msg"), "Couldn't read your saved data: " + row.error.message, "err"); return; }
    var saved = row.data;
    $("sync-state").textContent = saved
      ? count(saved.data) + " calculator" + (count(saved.data) === 1 ? "" : "s") + " saved, last on " + new Date(saved.updated_at).toLocaleString()
      : "Nothing saved to your account yet.";
    // First sign-in on a new device: fill an empty browser from the account.
    if (saved && count(collect()) === 0 && count(saved.data) > 0) {
      Object.keys(saved.data).forEach(function (k) { localStorage.setItem(k, JSON.stringify(saved.data[k])); });
      msg($("sync-msg"), "Loaded your saved calculators into this browser.", "ok");
    }
  }

  $("signin-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    var email = $("signin-email").value.trim();
    if (!email) return;
    $("signin-btn").disabled = true;
    var r = await sb.auth.signInWithOtp({ email: email, options: { emailRedirectTo: location.origin + "/account/" } });
    $("signin-btn").disabled = false;
    if (r.error) msg($("signin-msg"), r.error.message, "err");
    else msg($("signin-msg"), "Check " + email + " for a sign-in link. It opens this page signed in.", "ok");
  });

  $("save-btn").addEventListener("click", async function () {
    var s = (await sb.auth.getSession()).data.session; if (!s) return;
    var data = collect();
    var r = await sb.from("saved_data").upsert({ user_id: s.user.id, data: data, updated_at: new Date().toISOString() });
    if (r.error) msg($("sync-msg"), "Couldn't save: " + r.error.message, "err");
    else { msg($("sync-msg"), "Saved " + count(data) + " calculator" + (count(data) === 1 ? "" : "s") + " to your account.", "ok"); render(); }
  });

  $("load-btn").addEventListener("click", async function () {
    var s = (await sb.auth.getSession()).data.session; if (!s) return;
    var r = await sb.from("saved_data").select("data").eq("user_id", s.user.id).maybeSingle();
    if (r.error || !r.data) { msg($("sync-msg"), r.error ? r.error.message : "Nothing saved yet.", "err"); return; }
    Object.keys(r.data.data).forEach(function (k) { localStorage.setItem(k, JSON.stringify(r.data.data[k])); });
    msg($("sync-msg"), "Loaded " + count(r.data.data) + " calculator" + (count(r.data.data) === 1 ? "" : "s") + " into this browser.", "ok");
  });

  $("signout-btn").addEventListener("click", async function () { await sb.auth.signOut(); render(); });
  sb.auth.onAuthStateChange(function () { render(); });
  render();
  if (box) box.hidden = false;
})();
