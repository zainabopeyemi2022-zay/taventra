// ==========================================
// TAVENTRA - EVENT REGISTRATION
// ==========================================

const form = document.getElementById("registrationForm");
const ticketSelect = document.getElementById("ticketType");
const formMessage = document.getElementById("formMessage");
const submitButton = form.querySelector('button[type="submit"]');
const registrationLayout = document.querySelector(".registration-layout");
const backLink = document.querySelector(".back-link");

const parameters = new URLSearchParams(window.location.search);
const eventId = parameters.get("event");

let selectedEvent = null;
let isSampleEvent = false;
let currentUser = null;

// ==========================================
// CATEGORY NAMES
// ==========================================
const categoryNames = {
    creative: "CREATIVE & CULTURE",
    business: "BUSINESS & NETWORKING",
    faith: "FAITH & COMMUNITY",
    learning: "LEARNING & WORKSHOPS"
};

// ==========================================
// FORMATTERS
// ==========================================
function formatPrice(price) {
    const amount = Number(price);
    return amount === 0 ? "Free" : `₦${amount.toLocaleString("en-NG")}`;
}

function formatDate(dateValue) {
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Lagos"
    }).format(new Date(dateValue));
}

// ==========================================
// UI HELPERS
// ==========================================
function showMessage(message, type = "error") {
    formMessage.textContent = message;
    formMessage.style.color = type === "success" ? "#218653" : "#c03939";
}

function showError(htmlMessage) {
    registrationLayout.innerHTML = `
        <div class="empty-state">
            <h2>Registration unavailable</h2>
            <p>${htmlMessage}</p>
            <a href="events.html" class="button button-dark">
                Explore other events ↗
            </a>
        </div>
    `;
}

// ==========================================
// CHECK USER LOGIN
// ==========================================
async function checkUser() {
    const { data, error } = await taventraSupabase.auth.getUser();

    if (error || !data.user) {
        const loginUrl =
            `login.html?redirect=${encodeURIComponent(window.location.href)}`;

        showError(`
            Please log in to your Taventra account before registering.<br><br>
            <a href="${loginUrl}" class="button button-dark">Log in to continue ↗</a>
        `);
        return false;
    }

    currentUser = data.user;
    return true;
}

// ==========================================
// LOAD ATTENDEE PROFILE
// ==========================================
async function loadProfile() {
    const { data: profile, error } = await taventraSupabase
        .from("profiles")
        .select("full_name, email, phone, role")
        .eq("id", currentUser.id)
        .single();

    if (error) throw error;

    if (profile.role !== "attendee") {
        showError("Only attendee accounts can register for events.");
        return false;
    }

    document.getElementById("fullName").value = profile.full_name || "";
    document.getElementById("email").value = profile.email || currentUser.email || "";
    document.getElementById("phone").value = profile.phone || "";

    return true;
}

// ==========================================
// POPULATE EVENT SUMMARY UI
// ==========================================
function populateEventSummary(event) {
    document.title = `Register for ${event.title} | Taventra`;

    if (backLink) {
        backLink.href = `event-details.html?event=${encodeURIComponent(event.id)}`;
        backLink.textContent = "← Back to event details";
    }

    document.getElementById("summaryTitle").textContent = event.title;
    document.getElementById("summaryCategory").textContent =
        categoryNames[event.category] || "EVENT";
    document.getElementById("summaryDate").textContent =
        `📅 ${formatDate(event.event_date)}`;
    document.getElementById("summaryLocation").textContent =
        `📍 ${event.location || "To be announced"}`;

    const summaryImage = document.getElementById("summaryImage");
    summaryImage.src = event.event_image ||
        "https://images.unsplash.com/photo-1492684223066-81342ee5ff30";
    summaryImage.alt = event.title;

    summaryImage.onerror = function () {
        this.src = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30";
    };

    const price = Number(event.ticket_price);
    const ticketName = price === 0 ? "General Admission" : "Standard Ticket";

    const option = document.createElement("option");
    option.value = ticketName;
    option.textContent = `${ticketName} — ${formatPrice(price)}`;

    ticketSelect.appendChild(option);
    ticketSelect.value = ticketName;

    document.getElementById("summaryPrice").textContent = formatPrice(price);
}

// ==========================================
// LOAD SELECTED EVENT
// ==========================================
async function loadEvent() {
    if (!eventId) {
        showError("No event was selected. Please return to Discover Events.");
        return false;
    }

    // 1. Check built-in sample events first
    const sampleEvents = typeof TAVENTRA_SAMPLE_EVENTS !== "undefined"
        ? TAVENTRA_SAMPLE_EVENTS
        : {};

    if (sampleEvents[eventId]) {
        selectedEvent = sampleEvents[eventId];
        isSampleEvent = true;
        populateEventSummary(selectedEvent);
        return true;
    }

    // 2. Otherwise load live event from Supabase
    const { data: event, error } = await taventraSupabase
        .from("events")
        .select(`
            id,
            title,
            description,
            category,
            event_date,
            location,
            event_image,
            ticket_price,
            event_format,
            status
        `)
        .eq("id", eventId)
        .eq("status", "published")
        .maybeSingle();

    if (error) throw error;

    if (!event) {
        showError("This event is unavailable or is no longer published.");
        return false;
    }

    selectedEvent = event;
    isSampleEvent = false;
    populateEventSummary(event);
    return true;
}

// ==========================================
// GENERATE REGISTRATION REFERENCE
// ==========================================
function generateReference() {
    const randomPart = crypto.randomUUID()
        .replace(/-/g, "")
        .slice(0, 10)
        .toUpperCase();

    return `TV-${randomPart}`;
}

// ==========================================
// HANDLE FORM SUBMISSION
// ==========================================
async function handleRegistration(event) {
    event.preventDefault();

    if (!selectedEvent || !currentUser) return;

    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const ticketType = ticketSelect.value;

    if (!fullName || !email || !phone || !ticketType) {
        showMessage("Please complete all fields.");
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMessage("Please enter a valid email address.");
        return;
    }

    if (!/^[0-9+\-\s()]{7,20}$/.test(phone)) {
        showMessage("Please enter a valid phone number.");
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Processing registration...";

    try {
        const price = Number(selectedEvent.ticket_price);
        const registrationReference = generateReference();

        // Demo/sample events cannot be inserted as UUID foreign keys in Supabase
        if (isSampleEvent) {
            showMessage(
                `Demo registration confirmed! Reference: ${registrationReference}`,
                "success"
            );
            submitButton.textContent = "Registration complete";
            setTimeout(() => {
                window.location.href = "attendee-dashboard.html";
            }, 2500);
            return;
        }

        const registrationStatus = price === 0 ? "confirmed" : "pending";

        const { data, error } = await taventraSupabase
            .from("registrations")
            .insert({
                event_id: selectedEvent.id,
                attendee_id: currentUser.id,
                ticket_type: ticketType,
                amount_paid: 0,
                registration_status: registrationStatus,
                registration_reference: registrationReference
            })
            .select()
            .single();

        if (error) throw error;

        const { error: profileError } = await taventraSupabase
            .from("profiles")
            .update({
                full_name: fullName,
                email: email,
                phone: phone
            })
            .eq("id", currentUser.id);

        if (profileError) {
            console.error("Profile update failed:", profileError);
        }

        const successMessage = price === 0
            ? "Your registration is confirmed!"
            : "Your registration has been received. Payment is still pending.";

        showMessage(
            `${successMessage} Reference: ${data.registration_reference}`,
            "success"
        );

        form.reset();
        ticketSelect.value = ticketType;
        submitButton.textContent = "Registration complete";

        setTimeout(() => {
            window.location.href = "attendee-dashboard.html";
        }, 3000);

    } catch (error) {
        console.error("Registration error:", error);

        if (error.code === "23505") {
            showMessage("You have already registered for this event.");
        } else {
            showMessage(error.message || "Registration failed. Please try again.");
        }

        submitButton.disabled = false;
        submitButton.textContent = "Complete registration ↗";
    }
}

// ==========================================
// INITIALISE REGISTRATION PAGE
// ==========================================
async function initialiseRegistration() {
    try {
        const loggedIn = await checkUser();
        if (!loggedIn) return;

        const profileLoaded = await loadProfile();
        if (!profileLoaded) return;

        const eventLoaded = await loadEvent();
        if (!eventLoaded) return;

        form.addEventListener("submit", handleRegistration);

    } catch (error) {
        console.error("Registration setup error:", error);
        showError("We couldn't prepare your registration. Please try again later.");
    }
}

initialiseRegistration();