const createEventForm = document.getElementById("createEventForm");

const saveDraftButton = document.getElementById("saveDraftButton");
const publishButton = document.getElementById("publishButton");

const formMessage = document.getElementById("formMessage");

const eventImageInput = document.getElementById("eventImage");
const previewImage = document.getElementById("previewImage");
const imagePreview = document.getElementById("imagePreview");

let currentUser = null;


// Check the organiser's login session.

async function checkOrganizer() {

    const { data, error } = await taventraSupabase.auth.getSession();

    if (error) {
        window.location.href = "login.html";
        return;
    }

    if (!data.session) {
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
    }

}


// Preview the event image.

eventImageInput.addEventListener("input", function () {

    const imageURL = eventImageInput.value.trim();

    if (!imageURL) {
        previewImage.hidden = true;
        imagePreview.querySelector("span").hidden = false;
        return;
    }

    previewImage.src = imageURL;

    previewImage.onload = function () {
        previewImage.hidden = false;
        imagePreview.querySelector("span").hidden = true;
    };

    previewImage.onerror = function () {
        previewImage.hidden = true;
        imagePreview.querySelector("span").hidden = false;
        imagePreview.querySelector("span").textContent =
            "Unable to load this image. Check the URL.";
    };

});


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

    if (Number.isNaN(eventDate.getTime()) || eventDate <= new Date()) {
        throw new Error("Please choose a future event date and time.");
    }

    if (image) {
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
    };

}


// Save or publish an event.

async function saveEvent(status) {

    formMessage.textContent = "";

    const activeButton = status === "published"
        ? publishButton
        : saveDraftButton;

    publishButton.disabled = true;
    saveDraftButton.disabled = true;

    activeButton.textContent = status === "published"
        ? "Publishing..."
        : "Saving...";

    try {

        if (!currentUser) {
            throw new Error("Please log in as an organiser.");
        }

        const eventDetails = getEventDetails();

        eventDetails.status = status;

        const { data, error } = await taventraSupabase
            .from("events")
            .insert(eventDetails)
            .select()
            .single();

        if (error) throw error;

        formMessage.textContent = status === "published"
            ? "Your event has been published successfully!"
            : "Your event has been saved as a draft!";

        formMessage.style.color = "#218653";

        setTimeout(() => {
            window.location.href = "organizer-dashboard.html";
        }, 1500);

    } catch (error) {

        console.error("Event creation error:", error);

        formMessage.textContent = error.message;
        formMessage.style.color = "#c03939";

        publishButton.disabled = false;
        saveDraftButton.disabled = false;

        publishButton.textContent = "Publish event ↗";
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