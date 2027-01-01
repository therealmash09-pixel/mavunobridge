
(() => {
  "use strict";

  /* =========================================================
     MAVUNOBRIDGE — GOOGLE AUTHENTICATION
     Supports Google sign-up and sign-in through Supabase.
  ========================================================= */

  const USER_KEY = "mavunobridge_demo_user_v1";

  const ROLES = [
    ["farmer", "Farmer: I sell produce"],
    ["buyer", "Buyer: I buy produce"],
    ["both", "Both: I buy and sell"],
    ["service_provider", "Service provider: I offer farm services"]
  ];

  let googleInProgress = false;

  /* ---------- SUPABASE CLIENT ---------- */

  function getClient() {
    if (window.mavunoDb) return window.mavunoDb;

    if (
      window.supabase &&
      window.MAVUNO_SUPABASE_URL &&
      window.MAVUNO_SUPABASE_ANON_KEY
    ) {
      window.mavunoDb = window.supabase.createClient(
        window.MAVUNO_SUPABASE_URL,
        window.MAVUNO_SUPABASE_ANON_KEY,
        {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        }
      );

      return window.mavunoDb;
    }

    return null;
  }

  function goHome() {
    let invited = false;
    try { const p = JSON.parse(localStorage.getItem("mb_pending_join")); invited = !!p && Date.now() - p.at < 864e5; } catch (e) {}
    window.location.replace(invited ? "group-buys.html" : "index.html");
  }

  /* ---------- GOOGLE SIGN-IN ---------- */

  async function startGoogle(button) {
    if (googleInProgress) return;

    const client = getClient();

    if (!client) {
      alert("Could not connect to MavunoBridge. Please refresh and try again.");
      return;
    }

    googleInProgress = true;

    const originalText = button.textContent;

    button.disabled = true;
    button.textContent = "Connecting to Google...";

    try {
      const redirectUrl = new URL(
        "login.html?google=1",
        window.location.href
      ).href;

      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl
        }
      });

      if (error) throw error;

    } catch (error) {
      console.error("MavunoBridge Google authentication:", error);

      alert("Google sign-in failed: " + error.message);

      button.disabled = false;
      button.textContent = originalText;

      googleInProgress = false;
    }
  }

  /* ---------- WAIT FOR GOOGLE SESSION ---------- */

  async function waitForSession(client) {
    const { data, error } = await client.auth.getSession();

    if (error) {
      console.error("Session error:", error);
      return null;
    }

    if (data?.session) {
      return data.session;
    }

    return new Promise(resolve => {
      let completed = false;
      let subscription;

      const finish = session => {
        if (completed) return;

        completed = true;

        clearTimeout(timer);

        subscription?.unsubscribe();

        resolve(session);
      };

      const timer = setTimeout(() => {
        finish(null);
      }, 10000);

      const result = client.auth.onAuthStateChange(
        (event, session) => {
          if (session) {
            finish(session);
          }
        }
      );

      subscription = result.data.subscription;
    });
  }

  /* ---------- ACCOUNT TYPE SELECTION ---------- */

  function askForRole() {
    return new Promise(resolve => {
      const overlay = document.createElement("div");

      overlay.style.cssText = `
        position:fixed;
        inset:0;
        z-index:99999;
        display:flex;
        align-items:center;
        justify-content:center;
        padding:16px;
        background:rgba(15,31,20,.72);
      `;

      const box = document.createElement("div");

      box.style.cssText = `
        width:min(440px,100%);
        padding:28px;
        border-radius:18px;
        background:#fff;
        box-shadow:0 20px 60px rgba(0,0,0,.25);
        font-family:inherit;
      `;

      const heading = document.createElement("h2");
      heading.textContent = "Karibu MavunoBridge!";

      heading.style.cssText = `
        margin:0 0 8px;
        color:#163321;
        font-size:1.35rem;
      `;

      const description = document.createElement("p");

      description.textContent =
        "One last step: how will you use MavunoBridge?";

      description.style.cssText = `
        margin:0 0 20px;
        color:#5a6c5b;
        font-size:.92rem;
        line-height:1.5;
      `;

      box.appendChild(heading);
      box.appendChild(description);

      ROLES.forEach(([value, label]) => {
        const choice = document.createElement("button");

        choice.type = "button";
        choice.textContent = label;

        choice.style.cssText = `
          display:block;
          width:100%;
          margin:0 0 10px;
          padding:14px;
          text-align:left;
          border:1px solid #d5dfd2;
          border-radius:12px;
          background:#f7faf5;
          color:#1e402b;
          font:inherit;
          font-weight:600;
          cursor:pointer;
        `;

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

  /* ---------- SAVE USER INFORMATION ---------- */

  function saveLocalUser(user, name) {
    try {
      localStorage.setItem(
        USER_KEY,
        JSON.stringify({
          id: user.id,
          name,
          email: user.email || ""
        })
      );
    } catch (error) {
      console.warn("Could not save local user:", error);
    }
  }

  /* ---------- FINISH GOOGLE AUTHENTICATION ---------- */

  async function finishGoogle() {
    const client = getClient();

    if (!client) {
      alert("MavunoBridge could not connect to Supabase.");
      return;
    }

    const session = await waitForSession(client);

    if (!session) {
      alert("Google sign-in did not finish. Please try again.");
      return;
    }

    const user = session.user;
    const metadata = user.user_metadata || {};

    const name =
      metadata.full_name ||
      metadata.name ||
      String(user.email || "").split("@")[0] ||
      "Friend";

    // Save user information for the marketplace header.
    saveLocalUser(user, name);

    try {
      // Find existing profile.
      const { data: profile, error } = await client
        .from("profiles")
        .select("display_name, role")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Profile lookup failed:", error.message);

        alert(
          "Your Google account is connected, but your profile could not be loaded. Please check your Supabase profiles table and permissions."
        );

        goHome();
        return;
      }

      // Create a profile for a new Google user.
      if (!profile) {
        const { error: insertError } = await client
          .from("profiles")
          .upsert({
            id: user.id,
            display_name: name
          });

        if (insertError) {
          console.error("Profile creation failed:", insertError);
          goHome();
          return;
        }

        // Ask new users to select their account type.
        const role = await askForRole();

        const { error: roleError } = await client
          .from("profiles")
          .update({ role })
          .eq("id", user.id);

        if (roleError) {
          console.error("Role saving failed:", roleError);
          alert("Your account was created, but your account type could not be saved.");
        }

      } else {
        // Update an existing profile's name if missing.
        if (!profile.display_name) {
          const { error: nameError } = await client
            .from("profiles")
            .update({ display_name: name })
            .eq("id", user.id);

          if (nameError) {
            console.warn("Name update failed:", nameError);
          }
        }

        // Existing users keep their saved account type.
        // No repeated account type selection.
      }

    } catch (error) {
      console.error("Google profile setup error:", error);
    }

    // Return to MavunoBridge marketplace.
    goHome();
  }

  /* ---------- INITIALISE ---------- */

  function init() {
    const buttons = document.querySelectorAll(
      "[data-google-auth], #googleSignInButton"
    );

    buttons.forEach(button => {
      button.addEventListener("click", () => {
        // Must agree to the Terms and Privacy Policy before continuing with Google.
        const agree = document.getElementById("termsAgree");

        if (agree && !agree.checked) {
          const wrap = agree.closest(".terms-agree");
          wrap?.classList.remove("needs-agree");
          void wrap?.offsetWidth;
          wrap?.classList.add("needs-agree");
          wrap?.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }

        startGoogle(button);
      });
    });

    const params = new URLSearchParams(
      window.location.search
    );

    if (params.get("google") === "1") {
      finishGoogle();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      init,
      { once: true }
    );
  } else {
    init();
  }

})();
