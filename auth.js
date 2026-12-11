
const client = window.nexusSupabase;

const form = document.querySelector("#authForm");
const message = document.querySelector("#authMessage");
const button = document.querySelector("#submitBtn");

let signupMode = false;

function showMessage(text, error = false) {
  message.textContent = text;
  message.classList.toggle("error", error);
}

function updateMode() {
  document.querySelector("#nameField").classList.toggle("hidden", !signupMode);
  document.querySelector("#fullName").required = signupMode;

  document.querySelector("#formHeading").textContent =
    signupMode ? "Create your account" : "Welcome back";

  document.querySelector("#formIntro").textContent =
    signupMode
      ? "Create an account to save your NEXUS workspace."
      : "Sign in to continue to your workspace.";

  button.innerHTML = signupMode
    ? 'Create account <span>→</span>'
    : 'Sign in <span>→</span>';

  document.querySelector("#switchText").textContent =
    signupMode ? "Already have an account?" : "New to NEXUS AI?";

  document.querySelector("#switchMode").textContent =
    signupMode ? "Sign in" : "Create account";

  document.querySelector("#password").autocomplete =
    signupMode ? "new-password" : "current-password";

  showMessage("");
}

document.querySelector("#switchMode").addEventListener("click", () => {
  signupMode = !signupMode;
  updateMode();
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!client) {
    showMessage(
      "Supabase connect nahi hua. URL aur publishable key supabase.js mein check karein.",
      true
    );
    return;
  }

  const email = document.querySelector("#email").value.trim();
  const password = document.querySelector("#password").value;
  const fullName = document.querySelector("#fullName").value.trim();

  button.disabled = true;
  button.textContent = "Please wait...";
  showMessage("Please wait...");

  try {
    if (signupMode) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName
          },
          emailRedirectTo: new URL("index.html", window.location.href).href
        }
      });

      if (error) throw error;

      if (data.session) {
        showMessage("Account created! Opening your workspace...");
        window.location.href = "index.html";
        return;
      }

      showMessage(
        "Account create ho gaya! Apni email inbox check karo aur verification link open karo. Uske baad sign in karo."
      );

    } else {
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      if (data.session) {
        showMessage("Login successful! Opening NEXUS AI...");
        window.location.href = "index.html";
        return;
      }

      showMessage("Login complete nahi hua. Dobara try karo.", true);
    }

  } catch (err) {
    showMessage(err.message || "Something went wrong. Please try again.", true);

  } finally {
    button.disabled = false;

    // Message ko clear mat karna.
    button.innerHTML = signupMode
      ? 'Create account <span>→</span>'
      : 'Sign in <span>→</span>';
  }
});

(async () => {
  if (!client) {
    showMessage("Supabase config load nahi hui. supabase.js check karo.", true);
    return;
  }

  try {
    const { data, error } = await client.auth.getSession();

    if (error) throw error;

    if (data.session) {
      window.location.href = "index.html";
    }
  } catch (err) {
    showMessage("Session check failed: " + err.message, true);
  }
})();

updateMode();
