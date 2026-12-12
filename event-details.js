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

function formatTime(value) {
    if (!value) return "";

    let dateObj;
    if (String(value).includes("T") || String(value).includes("+") || String(value).endsWith("Z")) {
        dateObj = new Date(value);
    } else {
        const parts = String(value).split(":");
        dateObj = new Date();
        dateObj.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
    }

    if (Number.isNaN(dateObj.getTime())) return "";

    return new Intl.DateTimeFormat("en-GB", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "Africa/Lagos"
    }).format(dateObj);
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
        scheduleContainer.innerHTML =
            `<p class="schedule-empty">The event schedule will be announced by the organiser.</p>`;
        return;
    }

    sessions.forEach(session => {
        const card = document.createElement("article");
        card.className = "schedule-card";

        const startTime = formatTime(session.start_time);
        const endTime = formatTime(session.end_time);
        const timeLabel = endTime ? `${startTime} – ${endTime}` : (startTime || "Scheduled session");

        const badge = document.createElement("span");
        badge.className = "schedule-time-badge";
        badge.textContent = timeLabel;

        const title = document.createElement("h3");
        title.textContent = session.session_title;

        card.append(badge, title);

        if (session.speaker_name) {
            const speaker = document.createElement("span");
            speaker.className = "schedule-speaker";
            speaker.textContent = `Speaker: ${session.speaker_name}`;
            card.appendChild(speaker);
        }

        const notes = session.session_description || session.description || "";
        if (notes) {
            const description = document.createElement("p");
            description.textContent = notes;
            card.appendChild(description);
        }

        scheduleContainer.appendChild(card);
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
    renderEventMedia(event);
}

// ==========================================
// MEDIA RENDER HELPERS (VIDEO & AUDIO)
// ==========================================
function getYouTubeEmbedUrl(url) {
    if (!url) return null;
    try {
        const parsed = new URL(url);
        if (parsed.hostname.includes("youtu.be")) {
            const id = parsed.pathname.replace("/", "").trim();
            return id ? `https://www.youtube.com/embed/${id}` : null;
        }
        if (parsed.hostname.includes("youtube.com")) {
            const id = parsed.searchParams.get("v");
            return id ? `https://www.youtube.com/embed/${id}` : null;
        }
    } catch {
        return null;
    }
    return null;
}

function renderEventMedia(event) {
    const section = document.getElementById("eventMediaSection");
    const container = document.getElementById("eventMediaContainer");
    if (!section || !container) return;

    container.innerHTML = "";
    let hasMedia = false;

    if (event.promo_video_url) {
        hasMedia = true;
        const embedUrl = getYouTubeEmbedUrl(event.promo_video_url);

        if (embedUrl) {
            const iframe = document.createElement("iframe");
            iframe.src = embedUrl;
            iframe.title = `${event.title} video preview`;
            iframe.loading = "lazy";
            iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
            iframe.allowFullscreen = true;
            iframe.className = "event-video-embed";
            container.appendChild(iframe);
        } else {
            const video = document.createElement("video");
            video.src = event.promo_video_url;
            video.controls = true;
            video.preload = "metadata";
            video.className = "event-video-player";
            container.appendChild(video);
        }
    }

    if (event.promo_audio_url) {
        hasMedia = true;
        const audio = document.createElement("audio");
        audio.src = event.promo_audio_url;
        audio.controls = true;
        audio.preload = "metadata";
        audio.className = "event-audio-player";
        container.appendChild(audio);
    }

    section.hidden = !hasMedia;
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

    const sampleEvents = typeof TAVENTRA_SAMPLE_EVENTS !== "undefined"
        ? TAVENTRA_SAMPLE_EVENTS
        : {};

    if (sampleEvents[eventId]) {
        const sample = sampleEvents[eventId];
        renderEvent(sample);
        renderSchedule(sample.schedules);
        return;
    }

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
                event_format,
                promo_video_url,
                promo_audio_url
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
                session_description,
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
        scheduleContainer.innerHTML =
            `<p class="schedule-empty">The event schedule is currently unavailable.</p>`;
    }
}

// ==========================================
// START
// ==========================================
loadEventDetails();