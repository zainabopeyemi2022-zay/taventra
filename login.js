// ==========================================
// TAVENTRA - LOGIN & SESSION REDIRECT
// ==========================================

const loginForm = document.getElementById("loginForm");
const authMessage = document.getElementById("authMessage");
const loginButton = document.getElementById("loginButton");

async function redirectByRole(userId) {
    // 1. If a safe same-origin redirect URL was passed, honor it first
    const params = new URLSearchParams(window.location.search);
    const redirectUrl = params.get("redirect");

    if (redirectUrl && redirectUrl.startsWith(window.location.origin)) {
        window.location.href = redirectUrl;
        return;
    }

    // 2. Otherwise route based on user role
    const { data: profile, error } = await taventraSupabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();

    if (error) throw error;

    if (profile.role === "organizer" || profile.role === "admin") {
        window.location.href = "organizer-dashboard.html";
    } else {
        window.location.href = "attendee-dashboard.html";
    }
}

// Check if user is already logged in (or just confirmed their email)
async function checkExistingSession() {
    try {
        const { data } = await taventraSupabase.auth.getSession();
        if (data?.session?.user) {
            authMessage.style.color = "#218653";
            authMessage.textContent = "Signed in! Redirecting to your workspace...";
            await redirectByRole(data.session.user.id);
        }
    } catch (error) {
        console.error("Session check error:", error);
    }
}

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";
    authMessage.textContent = "";

    try {
        const { data, error } = await taventraSupabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        authMessage.style.color = "#218653";
        authMessage.textContent = "Login successful! Redirecting...";

        await redirectByRole(data.user.id);

    } catch (error) {
        authMessage.style.color = "#c03939";
        authMessage.textContent = error.message;
        loginButton.disabled = false;
        loginButton.textContent = "Log in ↗";
    }
});

checkExistingSession();