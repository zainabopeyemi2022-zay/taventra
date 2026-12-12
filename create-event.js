const createEventForm = document.getElementById("createEventForm");

const saveDraftButton = document.getElementById("saveDraftButton");
const publishButton = document.getElementById("publishButton");

const formMessage = document.getElementById("formMessage");

const eventImageInput = document.getElementById("eventImage");
const previewImage = document.getElementById("previewImage");
const imagePreview = document.getElementById("imagePreview");

const eventImageFileInput = document.getElementById("eventImageFile");
let selectedImageFile = null;
let localPreviewUrl = null;

const eventVideoFileInput = document.getElementById("eventVideoFile");
const eventVideoUrlInput = document.getElementById("eventVideoUrl");
const eventAudioFileInput = document.getElementById("eventAudioFile");
const eventAudioUrlInput = document.getElementById("eventAudioUrl");

const scheduleRowsList = document.getElementById("scheduleRowsList");
const addScheduleRowBtn = document.getElementById("addScheduleRowBtn");
const eventDateInput = document.getElementById("eventDate");

let currentUser = null;
let editingEventId = null;
let existingEventRecord = null;


// Check the organiser's login session.

async function checkOrganizer() {

    const { data, error } = await taventraSupabase.auth.getSession();

    if (error || !data.session) {
        window.location.href = "login.html";
        return;
    }

    currentUser = data.session.user;

    const { data: profile, error: profileError } =
        await taventraSupabase
            .from("profiles")
            .select("role")
            .eq("id", currentUser.id)
            .single();

    if (profileError || profile.role !== "organizer") {
        window.location.href = "attendee-dashboard.html";
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const editId = params.get("edit");

    if (editId) {
        await loadEventForEditing(editId);
    } else if (addScheduleRowBtn) {
        createScheduleRow();
    }

}


// Format helpers for pre-filling date & time inputs in local time.

function toLocalDateInputValue(isoString) {
    if (!isoString) return "";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "";
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function toLocalTimeInputValue(isoString) {
    if (!isoString) return "";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "";
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
}


// Load existing event & schedule rows when editing.

async function loadEventForEditing(eventId) {
    try {
        const { data: event, error } = await taventraSupabase
            .from("events")
            .select("*")
            .eq("id", eventId)
            .eq("organizer_id", currentUser.id)
            .single();

        if (error || !event) {
            formMessage.textContent = "Could not load this event for editing.";
            formMessage.style.color = "#c03939";
            if (addScheduleRowBtn) createScheduleRow();
            return;
        }

        editingEventId = event.id;
        existingEventRecord = event;

        const headingTitle = document.querySelector(".create-event-heading h1");
        if (headingTitle) {
            headingTitle.innerHTML = `Edit <span>${event.title}.</span>`;
        }
        if (publishButton) {
            publishButton.textContent = "Save & publish ↗";
        }

        document.getElementById("eventTitle").value = event.title || "";
        document.getElementById("eventDescription").value = event.description || "";
        document.getElementById("eventCategory").value = event.category || "";
        document.getElementById("eventFormat").value = event.event_format || "";

        document.getElementById("eventDate").value = toLocalDateInputValue(event.event_date);
        document.getElementById("eventTime").value = toLocalTimeInputValue(event.event_date);
        document.getElementById("eventLocation").value = event.location || "";

        document.getElementById("ticketPrice").value = event.ticket_price ?? 0;
        document.getElementById("eventCapacity").value = event.capacity ?? "";

        if (event.event_image) {
            eventImageInput.value = event.event_image;
            showPreviewSource(event.event_image);
        }

        if (eventVideoUrlInput && event.promo_video_url) {
            eventVideoUrlInput.value = event.promo_video_url;
        }

        if (eventAudioUrlInput && event.promo_audio_url) {
            eventAudioUrlInput.value = event.promo_audio_url;
        }

        const { data: sessions } = await taventraSupabase
            .from("event_schedules")
            .select("session_title, session_description, start_time, end_time, speaker_name")
            .eq("event_id", event.id)
            .order("start_time", { ascending: true });

        if (scheduleRowsList) {
            scheduleRowsList.innerHTML = "";
        }

        if (sessions && sessions.length > 0) {
            sessions.forEach((s) => {
                createScheduleRow({
                    title: s.session_title || "",
                    speaker: s.speaker_name || "",
                    start: toLocalTimeInputValue(s.start_time),
                    end: toLocalTimeInputValue(s.end_time),
                    desc: s.session_description || ""
                });
            });
        } else {
            createScheduleRow();
        }

    } catch (err) {
        console.error("Failed to load event for edit:", err);
        formMessage.textContent = "Error loading event details.";
        formMessage.style.color = "#c03939";
    }
}


// Preview the event image.

function showPreviewSource(src) {
    previewImage.src = src;
    previewImage.onload = function () {
        previewImage.hidden = false;
        imagePreview.querySelector("span").hidden = true;
    };
    previewImage.onerror = function () {
        previewImage.hidden = true;
        imagePreview.querySelector("span").hidden = false;
        imagePreview.querySelector("span").textContent =
            "Unable to load this image. Check the file or URL.";
    };
}

function resetPreview() {
    previewImage.hidden = true;
    previewImage.removeAttribute("src");
    imagePreview.querySelector("span").hidden = false;
    imagePreview.querySelector("span").textContent =
        "Your event image preview will appear here.";
}

if (eventImageFileInput) {
    eventImageFileInput.addEventListener("change", function () {
        const file = eventImageFileInput.files?.[0];

        if (localPreviewUrl) {
            URL.revokeObjectURL(localPreviewUrl);
            localPreviewUrl = null;
        }

        if (!file) {
            selectedImageFile = null;
            const fallbackUrl = eventImageInput.value.trim();
            if (fallbackUrl) {
                showPreviewSource(fallbackUrl);
            } else {
                resetPreview();
            }
            return;
        }

        if (!file.type.startsWith("image/")) {
            selectedImageFile = null;
            eventImageFileInput.value = "";
            formMessage.textContent = "Please choose a valid image file (PNG, JPG, WEBP, or GIF).";
            formMessage.style.color = "#c03939";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            selectedImageFile = null;
            eventImageFileInput.value = "";
            formMessage.textContent = "Image must be 5 MB or smaller.";
            formMessage.style.color = "#c03939";
            return;
        }

        formMessage.textContent = "";
        selectedImageFile = file;
        localPreviewUrl = URL.createObjectURL(file);
        showPreviewSource(localPreviewUrl);
    });
}

eventImageInput.addEventListener("input", function () {
    if (selectedImageFile) return;

    const imageURL = eventImageInput.value.trim();
    if (!imageURL) {
        resetPreview();
        return;
    }

    showPreviewSource(imageURL);
});


// Upload image file to Supabase Storage if selected.

async function uploadEventImage() {
    if (!selectedImageFile) {
        return eventImageInput.value.trim() || null;
    }

    const ext = (selectedImageFile.name.split(".").pop() || "jpg")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
    const filePath = `${currentUser.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: uploadError } = await taventraSupabase.storage
        .from("event-images")
        .upload(filePath, selectedImageFile, {
            cacheControl: "3600",
            upsert: false
        });

    if (uploadError) {
        throw new Error(`Image upload failed: ${uploadError.message}`);
    }

    const { data: publicUrlData } = taventraSupabase.storage
        .from("event-images")
        .getPublicUrl(filePath);

    return publicUrlData?.publicUrl || null;
}


// Upload video or audio file to Supabase Storage if selected.

async function uploadMediaFile(file, folder, maxMb) {
    if (!file) return null;

    if (file.size > maxMb * 1024 * 1024) {
        throw new Error(`"${file.name}" exceeds the ${maxMb} MB limit.`);
    }

    const ext = (file.name.split(".").pop() || "bin")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
    const filePath = `${currentUser.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: uploadError } = await taventraSupabase.storage
        .from("event-media")
        .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false
        });

    if (uploadError) {
        throw new Error(`Media upload failed: ${uploadError.message}`);
    }

    const { data: publicUrlData } = taventraSupabase.storage
        .from("event-media")
        .getPublicUrl(filePath);

    return publicUrlData?.publicUrl || null;
}

async function resolveVideoAndAudioUrls() {
    const videoFile = eventVideoFileInput?.files?.[0] || null;
    const audioFile = eventAudioFileInput?.files?.[0] || null;

    const videoUrl = videoFile
        ? await uploadMediaFile(videoFile, "videos", 50)
        : (eventVideoUrlInput?.value.trim() || null);

    const audioUrl = audioFile
        ? await uploadMediaFile(audioFile, "audio", 20)
        : (eventAudioUrlInput?.value.trim() || null);

    return { videoUrl, audioUrl };
}


// Schedule builder rows.

function createScheduleRow(defaults = {}) {
    if (!scheduleRowsList) return;

    const row = document.createElement("div");
    row.className = "schedule-builder-item";

    row.innerHTML = `
        <div class="form-row">
            <div class="form-group">
                <label>Session title</label>
                <input type="text" class="sched-title" maxlength="140" placeholder="e.g. Opening Keynote & Welcome" value="${defaults.title || ""}">
            </div>
            <div class="form-group">
                <label>Speaker / host</label>
                <input type="text" class="sched-speaker" maxlength="120" placeholder="e.g. Tunde Adeyemi" value="${defaults.speaker || ""}">
            </div>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label>Start time</label>
                <input type="time" class="sched-start" value="${defaults.start || ""}">
            </div>
            <div class="form-group">
                <label>End time</label>
                <input type="time" class="sched-end" value="${defaults.end || ""}">
            </div>
        </div>
        <div class="form-group">
            <label>Session notes</label>
            <input type="text" class="sched-desc" maxlength="500" placeholder="Brief overview of what happens in this slot..." value="${defaults.desc || ""}">
        </div>
        <div class="schedule-item-footer">
            <button type="button" class="schedule-remove-btn">Remove session</button>
        </div>
    `;

    row.querySelector(".schedule-remove-btn").addEventListener("click", () => {
        row.remove();
    });

    scheduleRowsList.appendChild(row);
}

if (addScheduleRowBtn) {
    addScheduleRowBtn.addEventListener("click", () => createScheduleRow());
}

function buildScheduleRows(eventId, eventDateStr) {
    if (!scheduleRowsList) return [];

    const baseDate = eventDateStr || new Date().toISOString().split("T")[0];
    const items = Array.from(scheduleRowsList.querySelectorAll(".schedule-builder-item"));

    return items
        .map((item) => {
            const title = item.querySelector(".sched-title")?.value.trim() || "";
            const speaker = item.querySelector(".sched-speaker")?.value.trim() || null;
            const startVal = item.querySelector(".sched-start")?.value || "";
            const endVal = item.querySelector(".sched-end")?.value || "";
            const notes = item.querySelector(".sched-desc")?.value.trim() || null;

            if (!title) return null;

            const startDate = new Date(`${baseDate}T${startVal || "09:00"}:00`);
            if (Number.isNaN(startDate.getTime())) {
                throw new Error(`Invalid start time for session "${title}".`);
            }

            let endIso = null;
            if (endVal) {
                const endDate = new Date(`${baseDate}T${endVal}:00`);
                if (Number.isNaN(endDate.getTime()) || endDate <= startDate) {
                    throw new Error(`End time must be after start time for "${title}".`);
                }
                endIso = endDate.toISOString();
            }

            return {
                event_id: eventId,
                session_title: title,
                session_description: notes,
                speaker_name: speaker,
                start_time: startDate.toISOString(),
                end_time: endIso
            };
        })
        .filter(Boolean);
}


// Collect and validate event information.

function getEventDetails() {

    const title = document.getElementById("eventTitle").value.trim();
    const description = document.getElementById("eventDescription").value.trim();
    const category = document.getElementById("eventCategory").value;
    const format = document.getElementById("eventFormat").value;

    const date = document.getElementById("eventDate").value;
    const time = document.getElementById("eventTime").value;

    const location = document.getElementById("eventLocation").value.trim();

    const price = Number(document.getElementById("ticketPrice").value);

    const capacityValue = document.getElementById("eventCapacity").value;
    const capacity = capacityValue === "" ? null : Number(capacityValue);

    const image = eventImageInput.value.trim();

    if (!title || !description || !category || !format ||
        !date || !time || !location) {

        throw new Error("Please complete all required event fields.");

    }

    if (!Number.isFinite(price) || price < 0) {
        throw new Error("Please enter a valid ticket price.");
    }

    if (capacity !== null &&
        (!Number.isInteger(capacity) || capacity < 1)) {

        throw new Error("Please enter a valid event capacity.");

    }

    const eventDate = new Date(`${date}T${time}`);

    if (Number.isNaN(eventDate.getTime())) {
        throw new Error("Please choose a valid event date and time.");
    }

    // Only enforce "future date" when creating a brand-new event, so editing an existing event never blocks you
    if (!editingEventId && eventDate <= new Date()) {
        throw new Error("Please choose a future event date and time.");
    }

    if (!selectedImageFile && image) {
        try {
            const parsedImage = new URL(image);

            if (parsedImage.protocol !== "https:") {
                throw new Error();
            }

        } catch {
            throw new Error("Please enter a valid HTTPS image URL.");
        }
    }

    return {
        rawDate: date,
        payload: {
            organizer_id: currentUser.id,
            title,
            description,
            category,
            event_date: eventDate.toISOString(),
            location,
            event_image: image || null,
            ticket_price: price,
            capacity,
            event_format: format
        }
    };

}


// Save or publish an event (insert when new, update when editing).

async function saveEvent(status) {

    formMessage.textContent = "";

    const activeButton = status === "published"
        ? publishButton
        : saveDraftButton;

    publishButton.disabled = true;
    saveDraftButton.disabled = true;

    activeButton.textContent = editingEventId
        ? "Saving changes..."
        : (status === "published" ? "Publishing..." : "Saving...");

    try {

        if (!currentUser) {
            throw new Error("Please log in as an organiser.");
        }

        const { rawDate, payload } = getEventDetails();
        payload.status = status;
        payload.event_image = await uploadEventImage();

        const { videoUrl, audioUrl } = await resolveVideoAndAudioUrls();
        payload.promo_video_url = videoUrl;
        payload.promo_audio_url = audioUrl;

        let savedEvent;

        if (editingEventId) {
            const { data, error } = await taventraSupabase
                .from("events")
                .update(payload)
                .eq("id", editingEventId)
                .eq("organizer_id", currentUser.id)
                .select()
                .single();

            if (error) throw error;
            savedEvent = data;

            // Replace schedule rows cleanly with the updated list
            await taventraSupabase
                .from("event_schedules")
                .delete()
                .eq("event_id", editingEventId);
        } else {
            const { data, error } = await taventraSupabase
                .from("events")
                .insert(payload)
                .select()
                .single();

            if (error) throw error;
            savedEvent = data;
        }

        const scheduleRows = buildScheduleRows(savedEvent.id, rawDate);

        if (scheduleRows.length > 0) {
            const { error: scheduleError } = await taventraSupabase
                .from("event_schedules")
                .insert(scheduleRows);

            if (scheduleError) throw scheduleError;
        }

        formMessage.textContent = editingEventId
            ? "Your event changes have been saved!"
            : (status === "published"
                ? "Your event has been published!"
                : "Your event has been saved as a draft!");

        formMessage.style.color = "#218653";

        setTimeout(() => {
            window.location.href = "organizer-dashboard.html";
        }, 1200);

    } catch (error) {

        console.error("Event save error:", error);

        formMessage.textContent = error.message;
        formMessage.style.color = "#c03939";

        publishButton.disabled = false;
        saveDraftButton.disabled = false;

        publishButton.textContent = editingEventId ? "Save & publish ↗" : "Publish event ↗";
        saveDraftButton.textContent = "Save as draft";

    }

}


// Publish event.

createEventForm.addEventListener("submit", function (event) {

    event.preventDefault();

    saveEvent("published");

});


// Save as draft.

saveDraftButton.addEventListener("click", function () {

    if (!createEventForm.reportValidity()) {
        return;
    }

    saveEvent("draft");

});


checkOrganizer();