
"use strict";

const LOGIN_USER_KEY = "mavunobridge_demo_user_v1";

// Follows whichever address the site is on (GitHub Pages now, Vercel later).
const VERIFY_REDIRECT = new URL("login.html", window.location.href).href;

const loginEl = (selector) => document.querySelector(selector);

const TERMS_KEY = "mavunobridge_terms_accepted_v1";
const TERMS_VERSION = "2026-12-06";
const termsBox = loginEl("#termsAgree");

// Remember that this device already agreed, so returning users are not asked again.
try {
  if (termsBox && localStorage.getItem(TERMS_KEY) === TERMS_VERSION) {
    termsBox.checked = true;
  }
} catch (e) { /* storage blocked: the box simply starts unticked */ }

if (termsBox) {
  termsBox.addEventListener("change", () => {
    termsBox.closest(".terms-agree")?.classList.remove("needs-agree");
    try {
      if (termsBox.checked) localStorage.setItem(TERMS_KEY, TERMS_VERSION);
      else localStorage.removeItem(TERMS_KEY);
    } catch (e) { /* ignore */ }
  });
}

function termsAccepted() {
  if (!termsBox || termsBox.checked) return true;
  const wrap = termsBox.closest(".terms-agree");
  wrap?.classList.remove("needs-agree");
  void wrap?.offsetWidth;
  wrap?.classList.add("needs-agree");
  wrap?.scrollIntoView({ behavior: "smooth", block: "center" });
  return false;
}

const form = loginEl("#supabaseAuthForm");
const nameInput = loginEl("#loginName");
const emailInput = loginEl("#loginEmail");
const passwordInput = loginEl("#loginPassword");
const roleInput = loginEl("#loginRole");
const nameField = loginEl("#nameField");
const usernameInput = loginEl("#loginUsername");
const usernameField = loginEl("#usernameField");
const usernameHint = loginEl("#usernameHint");
const roleField = loginEl("#roleField");
const heading = loginEl("#authHeading");
const subtitle = loginEl("#authSubtitle");
const submitButton = loginEl("#authSubmitButton");
const modeToggle = loginEl("#authModeToggle");
const modePrompt = loginEl("#modePrompt");
const notice = loginEl("#loginNotice");

let isSignUp = true;
let authClient = null;

function showNotice(message) {
  notice.textContent = message;
}

function setLoading(loading) {
  submitButton.disabled = loading;
  modeToggle.disabled = loading;

  submitButton.textContent = loading
    ? "Please wait..."
    : isSignUp
      ? "Create account"
      : "Sign in";
}

function setMode(signUp) {
  isSignUp = signUp;

  heading.textContent = signUp
    ? "Create your account"
    : "Welcome back";

  subtitle.textContent = signUp
    ? "Join MavunoBridge and connect with Kenya's agricultural marketplace."
    : "Sign in to continue to MavunoBridge.";

  nameField.hidden = !signUp;
  usernameField.hidden = !signUp;
  usernameInput.required = signUp;
  usernameInput.disabled = !signUp;
  roleField.hidden = !signUp;
  const forgotBtn = document.getElementById("forgotPassword");
  if (forgotBtn) forgotBtn.hidden = signUp;

  nameInput.required = signUp;
  roleInput.required = signUp;

  nameInput.disabled = !signUp;
  roleInput.disabled = !signUp;

  passwordInput.autocomplete = signUp
    ? "new-password"
    : "current-password";

  submitButton.textContent = signUp
    ? "Create account"
    : "Sign in";

  modePrompt.textContent = signUp
    ? "Already have an account?"
    : "New to MavunoBridge?";

  modeToggle.textContent = signUp
    ? "Sign in"
    : "Create account";

  showNotice(
    signUp
      ? "Your account will be securely managed by Supabase."
      : "Enter your email and password to access your account."
  );
}

modeToggle.addEventListener("click", () => {
  setMode(!isSignUp);
});

function saveAuthenticatedUser(authUser) {
  const metadata = authUser.user_metadata || {};

  const user = {
    id: authUser.id,
    name:
      metadata.full_name ||
      authUser.email?.split("@")[0] ||
      "MavunoBridge User",
    email: authUser.email || "",
    role: metadata.role || "buyer",
    demo: false,
    signedInAt: Date.now()
  };

  localStorage.setItem(
    LOGIN_USER_KEY,
    JSON.stringify(user)
  );

  return user;
}

function redirectToMarketplace() {
  let invited = false;
  try { const p = JSON.parse(localStorage.getItem("mb_pending_join")); invited = !!p && Date.now() - p.at < 864e5; } catch (e) {}
  window.location.href = invited ? "group-buys.html" : "index.html";
}

function getFriendlyError(error) {
  const message = String(error?.message || "").toLowerCase();

  if (message.includes("email rate limit exceeded")) {
    return "Email sending limit reached. Please wait before requesting another email.";
  }

  if (message.includes("invalid login credentials")) {
    return "Incorrect email or password. Please check your details.";
  }

  if (message.includes("email not confirmed")) {
    return "Your email is not confirmed yet. Please check your inbox.";
  }

  if (
    message.includes("already registered") ||
    message.includes("already been registered")
  ) {
    return "This email already has an account. Please sign in instead.";
  }

  if (message.includes("password")) {
    return error.message;
  }

  if (message.includes("network") || message.includes("fetch")) {
    return "Connection problem. Please check your internet and try again.";
  }

  return error?.message || "Something went wrong. Please try again.";
}

function createSupabaseClient() {
  if (
    !window.supabase ||
    !window.MAVUNO_SUPABASE_URL ||
    !window.MAVUNO_SUPABASE_ANON_KEY
  ) {
    throw new Error(
      "Supabase has not loaded correctly. Please refresh the page."
    );
  }

  return window.supabase.createClient(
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
}

async function initializeAuthentication() {
  try {
    authClient = createSupabaseClient();

    const { data, error } = await authClient.auth.getSession();

    if (error) throw error;

    if (data.session?.user) {
      saveAuthenticatedUser(data.session.user);

      showNotice(
        "Your account is verified and you're signed in! Redirecting..."
      );

      setTimeout(redirectToMarketplace, 1200);
      return;
    }

    const hash = window.location.hash.toLowerCase();

    if (hash.includes("otp_expired")) {
      showNotice(
        "That verification link has expired or is invalid. Please wait before requesting a new confirmation email."
      );

      setMode(false);

      showNotice(
        "That verification link has expired or is invalid. Please wait before requesting a new confirmation email."
      );

    } else if (hash.includes("error=access_denied")) {
      showNotice(
        "We couldn't verify that link. Please check your email or try again later."
      );

      setMode(false);

    } else if (hash.includes("access_token")) {
      showNotice(
        "Processing your verification. Please wait..."
      );
    }

  } catch (error) {
    console.error("MavunoBridge initialization error:", error);
    showNotice(getFriendlyError(error));
  }
}

async function handleAuthentication(event) {
  event.preventDefault();

  if (!form.reportValidity()) return;

  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;

  if (isSignUp && !termsAccepted()) {
    showNotice("Please tick the box to agree to the Terms and Conditions and Privacy Policy before creating your account.");
    return;
  }

  if (!authClient) {
    showNotice(
      "Supabase is still loading. Please refresh and try again."
    );
    return;
  }

  setLoading(true);

  try {
    if (isSignUp) {
      const name = nameInput.value.trim();
      const role = roleInput.value;

      if (!name) {
        showNotice("Please enter your name.");
        return;
      }

      const username = usernameInput.value.trim().replace(/^@/, "").toLowerCase();
      if (!/^[a-z0-9_][a-z0-9_.]{1,18}[a-z0-9_]$/.test(username)) {
        showNotice("Username must be 3 to 20 letters, numbers, _ or . and cannot start or end with a dot.");
        return;
      }
      try {
        const free = await authClient.rpc("username_available", { p_username: username });
        if (!free.error && free.data === false) {
          showNotice("That username is taken or not allowed. Please try another one.");
          return;
        }
      } catch (checkError) { /* the check is skipped if the database step has not been run yet */ }

      const { data, error } = await authClient.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: VERIFY_REDIRECT,
          data: {
            full_name: name,
            username: username,
            role: role,
            terms_accepted_at: new Date().toISOString(),
            terms_version: TERMS_VERSION
          }
        }
      });

      if (error) throw error;

      if (data.session && data.user) {
        saveAuthenticatedUser(data.user);

        showNotice(
          "Account created successfully! Redirecting..."
        );

        setTimeout(redirectToMarketplace, 1000);

      } else {
        setMode(false);
        emailInput.value = email;

        showNotice(
          "Registration received! Please check your inbox and Spam folder for your confirmation email. Verify your account before signing in."
        );
      }

    } else {
      const { data, error } =
        await authClient.auth.signInWithPassword({
          email,
          password
        });

      if (error) {
        const message = String(error.message || "").toLowerCase();

        if (message.includes("email not confirmed")) {
          showNotice(
            "Your email is not verified yet. Please check your inbox for the confirmation email. No new email has been requested."
          );

          return;
        }

        throw error;
      }

      if (!data.user) {
        throw new Error(
          "Could not retrieve your account details."
        );
      }

      // Two-factor: if this account has it on, ask for the authenticator code first.
      if (window.MBMfa) {
        let need = false;
        try { need = await window.MBMfa.needsCode(authClient); } catch (e) { need = false; }
        if (need) {
          const ok = await window.MBMfa.ask(authClient, "Enter your sign-in code");
          if (!ok) {
            await authClient.auth.signOut();
            showNotice("Sign-in cancelled. Enter your password again and then the code from your authenticator app.");
            return;
          }
        }
      }

      saveAuthenticatedUser(data.user);

      showNotice(
        "Welcome back! Redirecting to MavunoBridge..."
      );

      setTimeout(redirectToMarketplace, 1000);
    }

  } catch (error) {
    console.error("MavunoBridge authentication error:", error);
    showNotice(getFriendlyError(error));

  } finally {
    setLoading(false);
  }
}

form.addEventListener("submit", handleAuthentication);

setMode(true);

try {
  const saved = JSON.parse(
    localStorage.getItem(LOGIN_USER_KEY) || "null"
  );

  if (saved) {
    emailInput.value = saved.email || "";
    nameInput.value = saved.name || "";

    roleInput.value = ["buyer", "farmer", "both"].includes(saved.role)
      ? saved.role
      : "buyer";
  }

} catch (error) {
  console.warn(
    "Could not restore previous login details:",
    error
  );
}

initializeAuthentication();


/* Forgot password: email a reset link (Supabase). */
document.getElementById("forgotPassword")?.addEventListener("click", async () => {
  const email = (emailInput && emailInput.value || "").trim();
  if (!authClient) {
    showNotice("Sign-in is not ready. Please refresh the page.");
    return;
  }
  if (!email) {
    showNotice("Type your email in the box above, then tap Forgot password again.");
    emailInput && emailInput.focus();
    return;
  }
  const btn = document.getElementById("forgotPassword");
  btn.disabled = true;
  try {
    const redirectTo = new URL("reset-password.html", window.location.href).href;
    const { error } = await authClient.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) {
      showNotice(error.message || "Could not send the email. Please try again in a minute.");
    } else {
      showNotice("If that email has an account, we sent a link to reset your password. Check your inbox and spam folder.");
    }
  } catch (e) {
    showNotice("Network problem. Please try again.");
  } finally {
    setTimeout(() => { btn.disabled = false; }, 30000); // gentle limit against repeat taps
  }
});
