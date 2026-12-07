// ==========================================
// TAVENTRA - DYNAMIC EVENT DETAILS
// ==========================================

const eventTitle = document.getElementById("eventTitle");
const eventCategory = document.getElementById("eventCategory");
const eventDate = document.getElementById("eventDate");
const eventLocation = document.getElementById("eventLocation");
const eventFormat = document.getElementById("eventFormat");
const eventPrice = document.getElementById("eventPrice");
const eventShortDescription = document.getElementById("eventShortDescription");
const eventDescription = document.getElementById("eventDescription");
const eventImage = document.getElementById("eventImage");
const highlightsContainer = document.getElementById("eventHighlights");
const scheduleContainer = document.getElementById("eventSchedule");
const registerButton = document.getElementById("registerButton");
const detailsPage = document.querySelector(".details-page");

// ==========================================
// CATEGORY & FORMAT MAPS
// ==========================================
const categoryNames = {
    creative: "CREATIVE & CULTURE",
    business: "BUSINESS & NETWORKING",
    faith: "FAITH & COMMUNITY",
    learning: "LEARNING & WORKSHOPS"
};

const formatNames = {
    physical: "In person",
    online: "Virtual",
    hybrid: "Hybrid"
};

// ==========================================
// FORMATTING HELPERS
// ==========================================
function formatDate(dateValue) {
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Lagos"
    }).format(new Date(dateValue));
}

function formatTime(timeValue) {
    if (!timeValue) return "";
    const parts = timeValue.split(":");
    const date = new Date();
    date.setHours(Number(parts[0]), Number(parts[1]), 0, 0);

    return new Intl.DateTimeFormat("en", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    }).format(date);
}

function formatPrice(price) {
    const amount = Number(price);
    if (amount === 0) return "Free";
    return `₦${amount.toLocaleString("en-NG")}`;
}

function getFirstSentence(text) {
    if (!text) return "Discover this experience on Taventra.";
    const match = text.match(/^[^.!?]+[.!?]/);
    return match ? match[0].trim() : text;
}

// ==========================================
// RENDER HELPERS
// ==========================================
function renderSchedule(sessions) {
    if (!scheduleContainer) return;
    scheduleContainer.innerHTML = "";

    if (!sessions || sessions.length === 0) {
        scheduleContainer.textContent =
            "The event schedule will be announced by the organiser.";
        return;
    }

    sessions.forEach(session => {
        const item = document.createElement("div");
        item.className = "schedule-item";

        const startTime = formatTime(session.start_time);
        const endTime = formatTime(session.end_time);
        const timeLabel = endTime ? `${startTime} – ${endTime}` : startTime;

        const time = document.createElement("span");
        time.textContent = timeLabel;

        const title = document.createElement("h3");
        title.textContent = session.session_title;

        const description = document.createElement("p");
        description.textContent = session.description || "";

        item.appendChild(time);
        item.appendChild(title);
        item.appendChild(description);

        if (session.speaker_name) {
            const speaker = document.createElement("p");
            speaker.textContent = `Speaker: ${session.speaker_name}`;
            item.appendChild(speaker);
        }

        scheduleContainer.appendChild(item);
    });
}

function renderHighlights(highlights) {
    if (!highlightsContainer) return;
    highlightsContainer.innerHTML = "";

    const items = highlights && highlights.length > 0
        ? highlights
        : [
            "Curated sessions and meaningful networking",
            "Direct engagement with organisers and attendees",
            "Seamless check-in and event updates"
        ];

    items.forEach(text => {
        const div = document.createElement("div");
        div.className = "highlight-item";

        const icon = document.createElement("span");
        icon.className = "highlight-icon";
        icon.textContent = "✦";

        const label = document.createElement("strong");
        label.textContent = text;

        div.append(icon, label);
        highlightsContainer.appendChild(div);
    });
}

function renderEvent(event) {
    document.title = `${event.title} | Taventra`;

    eventTitle.textContent = event.title;
    eventCategory.textContent = categoryNames[event.category] || "EVENT";
    eventDate.textContent = formatDate(event.event_date);
    eventLocation.textContent = event.location || "To be announced";
    eventFormat.textContent = formatNames[event.event_format] || "To be announced";
    eventPrice.textContent = formatPrice(event.ticket_price);

    eventShortDescription.textContent = getFirstSentence(event.description);
    eventDescription.textContent =
        event.description || "More event information coming soon.";

    eventImage.src = event.event_image ||
        "https://images.unsplash.com/photo-1492684223066-81342ee5ff30";
    eventImage.alt = event.title;

    eventImage.onerror = function () {
        this.src = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30";
    };

    registerButton.href = `register.html?event=${encodeURIComponent(event.id)}`;

    renderHighlights(event.highlights);
}

function showError(message) {
    detailsPage.innerHTML = `
        <div class="empty-state">
            <h2>Event unavailable</h2>
            <p>${message}</p>
            <a href="events.html" class="button button-dark">
                Explore other events ↗
            </a>
        </div>
    `;
}

// ==========================================
// LOAD EVENT DETAILS
// ==========================================
async function loadEventDetails() {
    const parameters = new URLSearchParams(window.location.search);
    const eventId = parameters.get("event");

    if (!eventId) {
        showError("No event was selected. Please return to Discover Events.");
        return;
    }

    // 1. Check shared sample events first
    const sampleEvents = typeof TAVENTRA_SAMPLE_EVENTS !== "undefined"
        ? TAVENTRA_SAMPLE_EVENTS
        : {};

    if (sampleEvents[eventId]) {
        const sample = sampleEvents[eventId];
        renderEvent(sample);
        renderSchedule(sample.schedules);
        return;
    }

    // 2. Otherwise query Supabase
    try {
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
                event_format
            `)
            .eq("id", eventId)
            .eq("status", "published")
            .maybeSingle();

        if (error) throw error;

        if (!event) {
            showError(
                "This event may have been removed, cancelled or is no longer published."
            );
            return;
        }

        renderEvent(event);
        await loadEventSchedule(event.id);

    } catch (error) {
        console.error("Error loading event:", error);
        showError(
            "We couldn't load this event right now. Please try again later."
        );
    }
}

// ==========================================
// LOAD SUPABASE EVENT SCHEDULE
// ==========================================
async function loadEventSchedule(eventId) {
    try {
        const { data: sessions, error } = await taventraSupabase
            .from("event_schedules")
            .select(`
                session_title,
                description,
                start_time,
                end_time,
                speaker_name
            `)
            .eq("event_id", eventId)
            .order("start_time", { ascending: true });

        if (error) throw error;

        renderSchedule(sessions);

    } catch (error) {
        console.error("Error loading schedule:", error);
        scheduleContainer.textContent =
            "The event schedule is currently unavailable.";
    }
}

// ==========================================
// START
// ==========================================
loadEventDetails();