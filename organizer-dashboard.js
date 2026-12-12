// ==========================================
// TAVENTRA - ORGANIZER DASHBOARD LOGIC
// ==========================================

const organizerName = document.getElementById("organizerName");
const totalCount = document.getElementById("totalCount");
const publishedCount = document.getElementById("publishedCount");
const registrationsCount = document.getElementById("registrationsCount");
const organizerLoading = document.getElementById("organizerLoading");
const organizerEventsGrid = document.getElementById("organizerEventsGrid");
const organizerEmptyState = document.getElementById("organizerEmptyState");
const logoutButton = document.getElementById("logoutButton");

let cachedEvents = [];
let cachedRegistrations = [];
let currentFilter = "all";

// ==========================================
// INJECT SUBTLE BUTTON & MODAL STYLES
// ==========================================
(function injectOrganizerHelpersCSS() {
    if (document.getElementById("taventra-org-helpers-css")) return;
    const style = document.createElement("style");
    style.id = "taventra-org-helpers-css";
    style.textContent = `
        .org-subtle-btn {
            background: transparent;
            border: 1px solid transparent;
            color: #161622;
            font: inherit;
            font-size: 14px;
            font-weight: 600;
            padding: 8px 14px;
            border-radius: 999px;
            cursor: pointer;
            transition: background-color 0.18s ease, color 0.18s ease, border-color 0.18s ease;
        }
        .org-subtle-btn:hover {
            background: #f2f0fa;
            color: #5b4ce6;
            border-color: #dfd9ff;
        }
        .org-subtle-btn.is-copied {
            background: #5b4ce6;
            color: #ffffff;
            border-color: #5b4ce6;
        }
        .stat-card-interactive {
            cursor: pointer;
            transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
        }
        .stat-card-interactive:hover {
            transform: translateY(-2px);
            border-color: #cfc8ff;
            box-shadow: 0 10px 24px rgba(24, 20, 56, 0.06);
        }
        .attendee-modal-backdrop {
            position: fixed;
            inset: 0;
            background: rgba(18, 18, 30, 0.52);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            z-index: 9999;
        }
        .attendee-modal-card {
            background: #ffffff;
            border-radius: 22px;
            max-width: 820px;
            width: 100%;
            max-height: 85vh;
            display: flex;
            flex-direction: column;
            box-shadow: 0 24px 60px rgba(15, 14, 34, 0.22);
            overflow: hidden;
        }
        .attendee-modal-header {
            padding: 22px 26px;
            border-bottom: 1px solid #eceaf4;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
        }
        .attendee-modal-body {
            padding: 20px 26px 26px;
            overflow-y: auto;
        }
        .attendee-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 14px;
        }
        .attendee-table th {
            text-align: left;
            padding: 10px 12px;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: #6b6b80;
            border-bottom: 1px solid #eceaf4;
        }
        .attendee-table td {
            padding: 12px;
            border-bottom: 1px solid #f3f2f8;
            color: #161622;
            vertical-align: top;
        }
    `;
    document.head.appendChild(style);
})();

// ==========================================
// ATTENDEE RECORDS MODAL + CSV EXPORT
// ==========================================
function openAttendeesModal(filterEventId = null) {
    const existing = document.getElementById("attendeeRecordsModal");
    if (existing) existing.remove();

    const eventMap = new Map(cachedEvents.map(ev => [ev.id, ev.title]));
    const rows = filterEventId
        ? cachedRegistrations.filter(r => r.event_id === filterEventId)
        : cachedRegistrations;

    const modalTitle = filterEventId
        ? `Attendees — ${eventMap.get(filterEventId) || "Event"}`
        : "All Event Registrations";

    const backdrop = document.createElement("div");
    backdrop.id = "attendeeRecordsModal";
    backdrop.className = "attendee-modal-backdrop";

    const tableRowsHtml = rows.length === 0
        ? `<p style="color:#5d5d72;padding:16px 0;">No attendees have registered yet.</p>`
        : `
            <div style="overflow-x:auto;">
                <table class="attendee-table">
                    <thead>
                        <tr>
                            <th>Attendee</th>
                            <th>Contact</th>
                            <th>Event</th>
                            <th>Ticket & Ref</th>
                            <th>Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows.map(r => {
                            const name = r.attendee?.full_name || "Attendee";
                            const email = r.attendee?.email || "—";
                            const phone = r.attendee?.phone || "—";
                            const evTitle = eventMap.get(r.event_id) || "Event";
                            const amount = Number(r.amount_paid || 0);
                            const amountLabel = amount === 0 ? "Free" : `₦${amount.toLocaleString("en-NG")}`;
                            return `
                                <tr>
                                    <td><strong>${escapeHtml(name)}</strong></td>
                                    <td>
                                        <div>${escapeHtml(email)}</div>
                                        <div style="color:#6b6b80;font-size:13px;">${escapeHtml(phone)}</div>
                                    </td>
                                    <td>${escapeHtml(evTitle)}</td>
                                    <td>
                                        <div>${escapeHtml(r.ticket_type || "Standard")}</div>
                                        <div style="color:#5b4ce6;font-size:12px;font-weight:600;">${escapeHtml(r.registration_reference || "")}</div>
                                    </td>
                                    <td><strong>${amountLabel}</strong></td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        `;

    backdrop.innerHTML = `
        <div class="attendee-modal-card" role="dialog" aria-modal="true">
            <div class="attendee-modal-header">
                <div>
                    <h2 style="margin:0;font-size:20px;">${escapeHtml(modalTitle)}</h2>
                    <p style="margin:4px 0 0;font-size:13px;color:#6b6b80;">${rows.length} registered attendee${rows.length === 1 ? "" : "s"}</p>
                </div>
                <div style="display:flex;gap:8px;align-items:center;">
                    ${rows.length > 0 ? `<button type="button" id="exportAttendeesCsvBtn" class="button button-dark button-small">Export CSV ↗</button>` : ""}
                    <button type="button" id="closeAttendeesModalBtn" class="org-subtle-btn">Close ✕</button>
                </div>
            </div>
            <div class="attendee-modal-body">
                ${tableRowsHtml}
            </div>
        </div>
    `;

    backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.remove();
    });

    document.body.appendChild(backdrop);

    document.getElementById("closeAttendeesModalBtn")?.addEventListener("click", () => {
        backdrop.remove();
    });

    document.getElementById("exportAttendeesCsvBtn")?.addEventListener("click", () => {
        const csvLines = [
            ["Full Name", "Email", "Phone", "Event", "Ticket Type", "Reference", "Amount Paid", "Status"].join(",")
        ];
        rows.forEach(r => {
            const line = [
                r.attendee?.full_name || "",
                r.attendee?.email || "",
                r.attendee?.phone || "",
                eventMap.get(r.event_id) || "",
                r.ticket_type || "",
                r.registration_reference || "",
                r.amount_paid ?? 0,
                r.registration_status || ""
            ].map(val => `"${String(val).replace(/"/g, '""')}"`).join(",");
            csvLines.push(line);
        });

        const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "taventra-attendees.csv";
        a.click();
        URL.revokeObjectURL(url);
    });
}

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// ==========================================
// RENDER EVENTS LIST
// ==========================================
function renderOrganizerEvents(user) {
    if (!organizerEventsGrid) return;
    organizerEventsGrid.innerHTML = "";

    const filteredEvents = currentFilter === "published"
        ? cachedEvents.filter(e => e.status === "published")
        : cachedEvents;

    if (cachedEvents.length === 0) {
        if (organizerEmptyState) organizerEmptyState.hidden = false;
        return;
    }

    if (organizerEmptyState) organizerEmptyState.hidden = true;

    filteredEvents.forEach(event => {
        const eventRegs = cachedRegistrations.filter(r => r.event_id === event.id);

        const card = document.createElement("article");
        card.className = "organizer-event-card";

        const image = document.createElement("img");
        image.src = event.event_image ||
            "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800";
        image.alt = event.title;
        image.loading = "lazy";

        const content = document.createElement("div");
        content.className = "organizer-event-content";

        const title = document.createElement("h3");
        title.textContent = event.title;

        const date = document.createElement("p");
        date.textContent =
            new Date(event.event_date).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });

        const location = document.createElement("p");
        location.textContent = event.location || "Location not specified";

        const metaRow = document.createElement("div");
        metaRow.style.cssText = "display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0;";

        const status = document.createElement("span");
        status.className = `event-status ${event.status}`;
        status.textContent = event.status;

        const attendeesBadge = document.createElement("button");
        attendeesBadge.type = "button";
        attendeesBadge.className = "org-subtle-btn";
        attendeesBadge.style.fontSize = "13px";
        attendeesBadge.textContent = `${eventRegs.length} attendee${eventRegs.length === 1 ? "" : "s"}`;
        attendeesBadge.addEventListener("click", () => openAttendeesModal(event.id));

        metaRow.append(status, attendeesBadge);

        const actions = document.createElement("div");
        actions.className = "organizer-event-actions";

        if (event.status === "draft") {
            const publishButton = document.createElement("button");
            publishButton.type = "button";
            publishButton.className = "button button-primary button-small";
            publishButton.textContent = "Publish event";

            publishButton.addEventListener("click", async () => {
                publishButton.disabled = true;
                publishButton.textContent = "Publishing...";

                const { error: updateError } = await taventraSupabase
                    .from("events")
                    .update({ status: "published" })
                    .eq("id", event.id)
                    .eq("organizer_id", user.id);

                if (updateError) {
                    console.error("Failed to publish draft:", updateError);
                    publishButton.disabled = false;
                    publishButton.textContent = "Publish event";
                    return;
                }

                await loadOrganizerDashboard();
            });

            actions.appendChild(publishButton);
        } else {
            const viewLink = document.createElement("a");
            viewLink.href = `event-details.html?event=${encodeURIComponent(event.id)}`;
            viewLink.className = "button button-dark button-small";
            viewLink.textContent = "View event ↗";
            actions.appendChild(viewLink);
        }

        const editLink = document.createElement("a");
        editLink.href = `create-event.html?edit=${encodeURIComponent(event.id)}`;
        editLink.className = "org-subtle-btn";
        editLink.textContent = "Edit";
        actions.appendChild(editLink);

        const copyLinkButton = document.createElement("button");
        copyLinkButton.type = "button";
        copyLinkButton.className = "org-subtle-btn";
        copyLinkButton.textContent = "Copy link";

        copyLinkButton.addEventListener("click", async () => {
            const shareUrl = new URL(
                `event-details.html?event=${encodeURIComponent(event.id)}`,
                window.location.href
            ).href;

            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(shareUrl);
                } else {
                    const helper = document.createElement("input");
                    helper.value = shareUrl;
                    document.body.appendChild(helper);
                    helper.select();
                    document.execCommand("copy");
                    helper.remove();
                }

                copyLinkButton.classList.add("is-copied");
                copyLinkButton.textContent = "Copied ✓";
                setTimeout(() => {
                    copyLinkButton.classList.remove("is-copied");
                    copyLinkButton.textContent = "Copy link";
                }, 1800);
            } catch (err) {
                console.error("Copy link failed:", err);
                copyLinkButton.textContent = "Copy failed";
                setTimeout(() => {
                    copyLinkButton.textContent = "Copy link";
                }, 1800);
            }
        });

        actions.appendChild(copyLinkButton);

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "button button-light button-small organizer-delete-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {
            const confirmed = await window.taventraConfirm({
                title: "Delete this event?",
                message: `"${event.title}" will be permanently removed. This cannot be undone.`,
                confirmText: "Delete event",
                danger: true
            });

            if (!confirmed) return;

            deleteButton.disabled = true;
            deleteButton.textContent = "Deleting...";

            const { error: deleteError } = await taventraSupabase
                .from("events")
                .delete()
                .eq("id", event.id)
                .eq("organizer_id", user.id);

            if (deleteError) {
                console.error("Failed to delete event:", deleteError);
                deleteButton.disabled = false;
                deleteButton.textContent = "Delete";
                return;
            }

            await loadOrganizerDashboard();
        });

        actions.appendChild(deleteButton);

        content.append(title, date, location, metaRow, actions);
        card.append(image, content);
        organizerEventsGrid.appendChild(card);
    });
}

// ==========================================
// LOAD ORGANIZER DASHBOARD
// ==========================================
async function loadOrganizerDashboard() {
    try {
        const { data: sessionData, error: sessionError } =
            await taventraSupabase.auth.getSession();

        if (sessionError || !sessionData.session) {
            window.location.href = "login.html";
            return;
        }

        const user = sessionData.session.user;

        // 1. Load organizer profile
        const { data: profile } = await taventraSupabase
            .from("profiles")
            .select("full_name, role")
            .eq("id", user.id)
            .maybeSingle();

        if (profile && profile.role === "attendee") {
            window.location.href = "attendee-dashboard.html";
            return;
        }

        if (organizerName) {
            organizerName.textContent =
                profile?.full_name || user.email.split("@")[0];
        }

        // 2. Load organizer events
        const { data: events, error: eventsError } = await taventraSupabase
            .from("events")
            .select(`
                id,
                title,
                event_date,
                location,
                event_image,
                status,
                created_at
            `)
            .eq("organizer_id", user.id)
            .order("created_at", { ascending: false });

        if (eventsError) throw eventsError;

        cachedEvents = events || [];
        const publishedEvents =
            cachedEvents.filter(event => event.status === "published");

        if (totalCount) {
            totalCount.textContent = cachedEvents.length;
        }

        if (publishedCount) {
            publishedCount.textContent = publishedEvents.length;
        }

        // 3. Load registrations + attendee contact records
        cachedRegistrations = [];

        if (cachedEvents.length > 0) {
            const eventIds = cachedEvents.map(event => event.id);

            const { data: regs, error: regsError } = await taventraSupabase
                .from("registrations")
                .select(`
                    id,
                    event_id,
                    attendee_id,
                    ticket_type,
                    amount_paid,
                    registration_status,
                    registration_reference,
                    created_at
                `)
                .in("event_id", eventIds)
                .order("created_at", { ascending: false });

            if (regsError) throw regsError;

            const rawRegs = regs || [];
            const attendeeIds = [...new Set(rawRegs.map(r => r.attendee_id).filter(Boolean))];

            let profilesMap = new Map();
            if (attendeeIds.length > 0) {
                const { data: attendeeProfiles } = await taventraSupabase
                    .from("profiles")
                    .select("id, full_name, email, phone")
                    .in("id", attendeeIds);

                (attendeeProfiles || []).forEach(p => {
                    profilesMap.set(p.id, p);
                });
            }

            cachedRegistrations = rawRegs.map(r => ({
                ...r,
                attendee: profilesMap.get(r.attendee_id) || null
            }));
        }

        if (registrationsCount) {
            registrationsCount.textContent = cachedRegistrations.length;
        }

        // Wire stat cards so organisers can click them
        const totalCard = totalCount?.closest(".stat-card");
        if (totalCard && !totalCard.dataset.bound) {
            totalCard.dataset.bound = "true";
            totalCard.classList.add("stat-card-interactive");
            totalCard.title = "View all events in your workspace";
            totalCard.addEventListener("click", () => {
                currentFilter = "all";
                renderOrganizerEvents(user);
                organizerEventsGrid?.scrollIntoView({ behavior: "smooth" });
            });
        }

        const publishedCard = publishedCount?.closest(".stat-card");
        if (publishedCard && !publishedCard.dataset.bound) {
            publishedCard.dataset.bound = "true";
            publishedCard.classList.add("stat-card-interactive");
            publishedCard.title = "Filter to published events";
            publishedCard.addEventListener("click", () => {
                currentFilter = "published";
                renderOrganizerEvents(user);
                organizerEventsGrid?.scrollIntoView({ behavior: "smooth" });
            });
        }

        const regsCard = registrationsCount?.closest(".stat-card");
        if (regsCard && !regsCard.dataset.bound) {
            regsCard.dataset.bound = "true";
            regsCard.classList.add("stat-card-interactive");
            regsCard.title = "Click to view attendee names, emails & phone numbers";
            regsCard.addEventListener("click", () => openAttendeesModal(null));
        }

        // Hide "Loading your events..."
        if (organizerLoading) {
            organizerLoading.hidden = true;
        }

        renderOrganizerEvents(user);

    } catch (error) {
        console.error("Organizer dashboard error:", error);

        if (organizerLoading) {
            organizerLoading.textContent =
                "We couldn't load your workspace. Please refresh and try again.";
        }
    }
}

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        const confirmed = await window.taventraConfirm({
            title: "Log out of Taventra?",
            message: "You will be signed out of your organiser workspace.",
            confirmText: "Log out",
            danger: true
        });

        if (!confirmed) return;

        await taventraSupabase.auth.signOut();
        window.location.href = "login.html";
    });
}

loadOrganizerDashboard();