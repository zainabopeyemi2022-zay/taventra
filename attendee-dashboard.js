const attendeeName = document.getElementById("attendeeName");
const welcomeName = document.getElementById("welcomeName");

const totalRegistrations = document.getElementById("totalRegistrations");
const upcomingEvents = document.getElementById("upcomingEvents");
const pastEvents = document.getElementById("pastEvents");

const eventsLoading = document.getElementById("eventsLoading");
const myEventsGrid = document.getElementById("myEventsGrid");
const emptyEvents = document.getElementById("emptyEvents");

const logoutButton = document.getElementById("logoutButton");


async function loadDashboard() {

    try {

        // Check whether a user is logged in.

        const { data: sessionData, error: sessionError } =
            await taventraSupabase.auth.getSession();

        if (sessionError) throw sessionError;

        const session = sessionData.session;

        if (!session) {
            window.location.href = "login.html";
            return;
        }

        const user = session.user;


        // Retrieve the user's profile.

        const { data: profile, error: profileError } =
            await taventraSupabase
                .from("profiles")
                .select("full_name, role")
                .eq("id", user.id)
                .single();

        if (profileError) throw profileError;


        // This page is reserved for attendees.

        if (profile.role !== "attendee") {
            eventsLoading.textContent =
                "This dashboard is for attendee accounts.";
            return;
        }


        const name = profile.full_name || "there";

        attendeeName.textContent = name.split(" ")[0];
        welcomeName.textContent = `Welcome, ${name.split(" ")[0]}!`;


        // Retrieve the user's registrations and event details.

        const { data: registrations, error: registrationError } =
            await taventraSupabase
                .from("registrations")
                .select(`
                    id,
                    ticket_type,
                    registration_status,
                    registration_reference,
                    created_at,
                    events (
                        title,
                        event_date,
                        location,
                        event_image,
                        category
                    )
                `)
                .eq("attendee_id", user.id)
                .order("created_at", { ascending: false });

        if (registrationError) throw registrationError;


        // Calculate dashboard statistics.

        const now = new Date();

        const upcoming = registrations.filter(registration =>
            registration.events &&
            new Date(registration.events.event_date) >= now &&
            registration.registration_status === "confirmed"
        );

        const past = registrations.filter(registration =>
            registration.events &&
            new Date(registration.events.event_date) < now
        );

        totalRegistrations.textContent = registrations.length;
        upcomingEvents.textContent = upcoming.length;
        pastEvents.textContent = past.length;


        // Display registrations.

        myEventsGrid.innerHTML = "";

        if (registrations.length === 0) {

            emptyEvents.hidden = false;
            eventsLoading.hidden = true;
            return;

        }


        registrations.forEach(registration => {

            const event = registration.events;

            if (!event) return;

            const eventDate = new Date(event.event_date);

            const formattedDate = eventDate.toLocaleDateString(
                "en-GB",
                {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                }
            );

            const card = document.createElement("article");

            card.className = "my-event-card";

            const image = document.createElement("img");
            image.src = event.event_image ||
                "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800";

            image.alt = event.title;
            image.loading = "lazy";

            const content = document.createElement("div");
            content.className = "my-event-content";

            const title = document.createElement("h3");
            title.textContent = event.title;

            const date = document.createElement("p");
            date.textContent = `Date: ${formattedDate}`;

            const location = document.createElement("p");
            location.textContent = `Location: ${event.location || "To be announced"}`;

            const ticket = document.createElement("p");
            ticket.textContent = `Ticket: ${registration.ticket_type}`;

            const badge = document.createElement("span");
            badge.className = "registration-badge";
            badge.textContent = registration.registration_status;

            const reference = document.createElement("div");
            reference.className = "ticket-reference";
            reference.textContent =
                `Registration reference: ${registration.registration_reference}`;

            content.append(
                title,
                date,
                location,
                ticket,
                badge,
                reference
            );

            card.append(image, content);

            myEventsGrid.appendChild(card);

        });

        eventsLoading.hidden = true;

    } catch (error) {

        console.error("Dashboard error:", error);

        eventsLoading.textContent =
            "We couldn't load your dashboard. Please refresh and try again.";

    }

}


// Log out.

logoutButton.addEventListener("click", async function () {

    logoutButton.disabled = true;
    logoutButton.textContent = "Logging out...";

    const { error } = await taventraSupabase.auth.signOut();

    if (error) {
        console.error(error);
        logoutButton.disabled = false;
        logoutButton.textContent = "Log out";
        return;
    }

    window.location.href = "login.html";

});


loadDashboard();