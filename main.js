// ==========================================
// TAVENTRA - GLOBAL NAVIGATION & AUTH HEADER
// ==========================================

const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');

if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
        const isOpen = mainNav.classList.toggle('open');
        menuToggle.setAttribute('aria-expanded', String(isOpen));
        menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
    });
}

const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

// Update header buttons on public pages if user is already logged in
async function syncPublicHeaderAuth() {
    if (typeof taventraSupabase === "undefined") return;

    const headerActions = document.querySelector(".header-actions");
    // Only run on public pages that still show "Log in"
    if (!headerActions || !headerActions.querySelector('a[href="login.html"]')) return;

    try {
        const { data } = await taventraSupabase.auth.getSession();
        const user = data?.session?.user;
        if (!user) return;

        let dashboardUrl = "attendee-dashboard.html";
        const { data: profile } = await taventraSupabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .maybeSingle();

        if (profile?.role === "organizer" || profile?.role === "admin") {
            dashboardUrl = "organizer-dashboard.html";
        }

        headerActions.innerHTML = `
            <a class="login-link" href="${dashboardUrl}">My dashboard</a>
            <button type="button" id="headerLogoutBtn" class="button button-dark button-small" style="border:none; cursor:pointer;">
                Log out
            </button>
        `;

        document.getElementById("headerLogoutBtn").addEventListener("click", async () => {
            await taventraSupabase.auth.signOut();
            window.location.href = "index.html";
        });
    } catch (err) {
        console.error("Header auth sync error:", err);
    }
}

syncPublicHeaderAuth();