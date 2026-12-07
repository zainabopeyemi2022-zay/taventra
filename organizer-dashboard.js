const organizerName = document.getElementById("organizerName");
const totalEvents = document.getElementById("totalEvents");
const publishedEvents = document.getElementById("publishedEvents");
const totalAttendees = document.getElementById("totalAttendees");

const organizerLoading = document.getElementById("organizerLoading");
const organizerEventsGrid = document.getElementById("organizerEventsGrid");
const organizerEmptyState = document.getElementById("organizerEmptyState");

const logoutButton = document.getElementById("logoutButton");


async function loadOrganizerDashboard() {

    try {

        // Check the current login session.

        const { data: sessionData, error: sessionError } =
            await taventraSupabase.auth.getSession();

        if (sessionError) throw sessionError;

        const session = sessionData.session;

        if (!session) {
            window.location.href = "login.html";
            return;
        }

        const user = session.user;


        // Retrieve the user's profile and role.

        const { data: profile, error: profileError } =
            await taventraSupabase
                .from("profiles")
                .select("full_name, role")
                .eq("id", user.id)
                .single();

        if (profileError) throw profileError;

        if (profile.role !== "organizer") {
            window.location.href = "attendee-dashboard.html";
            return;
        }

        organizerName.textContent =
            profile.full_name || "Organiser";


        // Retrieve events belonging to this organiser.

        const { data: events, error: eventsError } =
            await taventraSupabase
                .from("events")
                .select("*")
                .eq("organizer_id", user.id)
                .order("created_at", { ascending: false });

        if (eventsError) throw eventsError;


        // Calculate statistics.

        const published = events.filter(
            event => event.status === "published"
        );

        const eventIds = events.map(event => event.id);

        let registrationCount = 0;

        if (eventIds.length > 0) {

            const { count, error: countError } =
                await taventraSupabase
                    .from("registrations")
                    .select("*", { count: "exact", head: true })
                    .in("event_id", eventIds);

            if (countError) throw countError;

            registrationCount = count || 0;
        }

        totalEvents.textContent = events.length;
        publishedEvents.textContent = published.length;
        totalAttendees.textContent = registrationCount;


        // Display events.

        organizerEventsGrid.innerHTML = "";

        if (events.length === 0) {

            organizerEmptyState.hidden = false;
            organizerLoading.hidden = true;
            return;
        }


        events.forEach(event => {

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

            const status = document.createElement("span");
            status.className = `event-status ${event.status}`;
            status.textContent = event.status;

            content.append(title, date, location, status);
            card.append(image, content);

            organizerEventsGrid.appendChild(card);

        });

        organizerLoading.hidden = true;

    } catch (error) {

        console.error("Organiser dashboard error:", error);

        organizerLoading.textContent =
            "We couldn't load your workspace. Please refresh and try again.";

    }

}


// Log out.

logoutButton.addEventListener("click", async function () {

    logoutButton.disabled = true;

    const { error } = await taventraSupabase.auth.signOut();

    if (error) {
        console.error(error);
        logoutButton.disabled = false;
        return;
    }

    window.location.href = "login.html";

});


loadOrganizerDashboard();