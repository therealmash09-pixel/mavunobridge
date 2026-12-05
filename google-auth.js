(() => {
  "use strict";

  /* =========================================================
     MAVUNOBRIDGE — CONTINUE WITH GOOGLE
     One button for both sign up and sign in.
     After Google sends the person back here, we save their name
     for the header and ask new users for their account type.
  ========================================================= */

  const USER_KEY = "mavunobridge_demo_user_v1";
  const ROLES = [
    ["farmer", "🌾 Farmer: I sell produce"],
    ["buyer", "🛒 Buyer: I buy produce"],
    ["both", "🔁 Both: I buy and sell"],
    ["service_provider", "🚜 Service provider: I offer farm services"]
  ];

  function getClient() {
    if (window.mavunoDb) return window.mavunoDb;
    if (window.supabase && window.MAVUNO_SUPABASE_URL && window.MAVUNO_SUPABASE_ANON_KEY) {
      window.mavunoDb = window.supabase.createClient(
        window.MAVUNO_SUPABASE_URL,
        window.MAVUNO_SUPABASE_ANON_KEY,
        { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
      );
      return window.mavunoDb;
    }
    return null;
  }

  function goHome() {
    window.location.replace("index.html");
  }

  /* ---------- 1. Button click: open Google ---------- */
  async function startGoogle(button) {
    const client = getClient();
    if (!client) {
      alert("Could not connect. Please refresh the page and try again.");
      return;
    }

    const original = button.textContent;
    button.disabled = true;
    button.textContent = "Opening Google...";

    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: new URL("login.html?google=1", window.location.href).href
      }
    });

    if (error) {
      console.error("Google sign-in error:", error);
      alert("Google sign-in failed: " + error.message);
      button.disabled = false;
      button.textContent = original;
    }
  }

  /* ---------- 2. Back from Google: wait for the session ---------- */
  function waitForSession(client) {
    return new Promise(resolve => {
      client.auth.getSession().then(({ data }) => {
        if (data?.session) { resolve(data.session); return; }

        const timer = window.setTimeout(() => resolve(null), 8000);
        const { data: listener } = client.auth.onAuthStateChange((event, session) => {
          if (session) {
            window.clearTimeout(timer);
            listener?.subscription?.unsubscribe();
            resolve(session);
          }
        });
      });
    });
  }

  /* ---------- 3. New users: choose account type ---------- */
  function askForRole() {
    return new Promise(resolve => {
      const overlay = document.createElement("div");
      overlay.style.cssText =
        "position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;" +
        "padding:16px;background:rgba(15,31,20,.65);";

      const box = document.createElement("div");
      box.style.cssText =
        "width:min(440px,100%);padding:26px;border-radius:18px;background:#fff;" +
        "box-shadow:0 20px 60px rgba(0,0,0,.25);font-family:inherit;";

      box.innerHTML =
        '<h2 style="margin:0 0 6px;color:#163321;font-size:1.35rem;">Karibu MavunoBridge! 🌱</h2>' +
        '<p style="margin:0 0 18px;color:#5a6c5b;font-size:.92rem;line-height:1.5;">' +
        "One last step: how will you use MavunoBridge?</p>";

      ROLES.forEach(([value, label]) => {
        const choice = document.createElement("button");
        choice.type = "button";
        choice.textContent = label;
        choice.style.cssText =
          "display:block;width:100%;margin:0 0 10px;padding:13px 14px;text-align:left;" +
          "border:1px solid #d5dfd2;border-radius:12px;background:#f7faf5;color:#1e402b;" +
          "font:inherit;font-weight:600;cursor:pointer;";
        choice.addEventListener("click", () => {
          overlay.remove();
          resolve(value);
        });
        box.appendChild(choice);
      });

      overlay.appendChild(box);
      document.body.appendChild(overlay);
    });
  }

  async function finishGoogle() {
    const client = getClient();
    if (!client) return;

    const session = await waitForSession(client);
    if (!session) {
      alert("Google sign-in did not finish. Please try again.");
      return;
    }

    const user = session.user;
    const meta = user.user_metadata || {};
    const name = meta.full_name || meta.name || String(user.email || "").split("@")[0] || "Friend";

    // Header greeting ("Sasa, Name") on every page.
    try {
      localStorage.setItem(USER_KEY, JSON.stringify({ id: user.id, name, email: user.email || "" }));
    } catch (_) { /* storage blocked: fine */ }

    try {
      // Look up their profile.
      let { data: profile, error } = await client
        .from("profiles")
        .select("display_name, role")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        // Profiles table has no "role" column: just make sure the name is saved.
        console.warn("Profile role check skipped:", error.message);
        await client.from("profiles").update({ display_name: name }).eq("id", user.id);
        goHome();
        return;
      }

      // Brand-new Google user with no profile row yet: create one.
      if (!profile) {
        await client.from("profiles").upsert({ id: user.id, display_name: name });
        profile = { display_name: name, role: null };
      } else if (!profile.display_name) {
        await client.from("profiles").update({ display_name: name }).eq("id", user.id);
      }

      // No account type yet: ask once.
      if (!profile.role) {
        const role = await askForRole();
        const { error: roleError } = await client.from("profiles").update({ role }).eq("id", user.id);
        if (roleError) console.warn("Could not save account type:", roleError.message);
      }
    } catch (profileError) {
      console.warn("Profile setup skipped:", profileError);
    }

    goHome();
  }

  /* ---------- Start ---------- */
  function init() {
    document.querySelectorAll("[data-google-auth], #googleSignInButton").forEach(button => {
      button.addEventListener("click", () => startGoogle(button));
    });

    if (new URLSearchParams(window.location.search).get("google") === "1") {
      finishGoogle();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
