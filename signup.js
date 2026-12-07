// ==========================================
// TAVENTRA - SIGNUP
// ==========================================

const signupForm = document.getElementById("signupForm");
const authMessage = document.getElementById("authMessage");
const signupButton = document.getElementById("signupButton");

async function checkExistingSession() {
    const { data } = await taventraSupabase.auth.getSession();
    if (data?.session?.user) {
        window.location.href = "events.html";
    }
}

signupForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;
    const role = document.getElementById("role").value;

    if (fullName.length < 2) {
        authMessage.style.color = "#c03939";
        authMessage.textContent = "Please enter your full name.";
        return;
    }

    if (password.length < 8) {
        authMessage.style.color = "#c03939";
        authMessage.textContent = "Your password must be at least 8 characters.";
        return;
    }

    signupButton.disabled = true;
    signupButton.textContent = "Creating account...";
    authMessage.textContent = "";

    try {
        const redirectTo = new URL("login.html", window.location.href).href;

        const { data, error } = await taventraSupabase.auth.signUp({
            email,
            password,
            options: {
                emailRedirectTo: redirectTo,
                data: {
                    full_name: fullName,
                    phone,
                    role
                }
            }
        });

        if (error) throw error;

        if (data.session) {
            authMessage.style.color = "#218653";
            authMessage.textContent =
                "Your account has been created successfully. Redirecting...";

            window.location.href = role === "organizer"
                ? "organizer-dashboard.html"
                : "attendee-dashboard.html";
        } else {
            authMessage.style.color = "#218653";
            authMessage.textContent =
                "Account created! Please check your email to confirm your account before logging in.";
            signupButton.textContent = "Account created";
        }

    } catch (error) {
        authMessage.style.color = "#c03939";
        authMessage.textContent = error.message;
        signupButton.disabled = false;
        signupButton.textContent = "Create account ↗";
    }
});

checkExistingSession();