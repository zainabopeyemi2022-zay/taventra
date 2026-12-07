// ======================================
// TAVENTRA - EVENT DISCOVERY
// ======================================

const eventsGrid = document.getElementById("eventsGrid");
const filterButtons = document.querySelectorAll(".filter-chip");
const searchInput = document.getElementById("eventSearch");
const searchButton = document.getElementById("searchButton");
const resultsCount = document.getElementById("resultsCount");
const emptyState = document.getElementById("emptyState");
const demoNote = document.querySelector(".demo-note");

let selectedCategory = "all";


// ======================================
// CATEGORY NAMES
// ======================================

const categoryNames = {
    creative: "CREATIVE & CULTURE",
    business: "BUSINESS & NETWORKING",
    faith: "FAITH & COMMUNITY",
    learning: "LEARNING & WORKSHOPS"
};


// ======================================
// SAFE HTML OUTPUT
// ======================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);

}


// ======================================
// DATE FORMATTING
// ======================================

function formatEventDate(dateValue) {

    const date = new Date(dateValue);

    return {
        day: new Intl.DateTimeFormat("en", {
            day: "2-digit",
            timeZone: "Africa/Lagos"
        }).format(date),

        month: new Intl.DateTimeFormat("en", {
            month: "short",
            year: "numeric",
            timeZone: "Africa/Lagos"
        }).format(date).toUpperCase()
    };

}


// ======================================
// PRICE FORMATTING
// ======================================

function formatPrice(price) {

    const amount = Number(price);

    if (amount === 0) {
        return "Free registration";
    }

    return `₦${amount.toLocaleString("en-NG")} onwards`;

}


// ======================================
// CREATE EVENT CARD
// ======================================

function createEventCard(event) {

    const date = formatEventDate(event.event_date);

    const category = categoryNames[event.category] || "EVENT";

    const formatNames = {
        physical: "In person",
        online: "Virtual",
        hybrid: "Hybrid"
    };

    const eventFormat = formatNames[event.event_format] || "";

    const location = event.location || "Location to be announced";

    const image = event.event_image ||
        "https://images.unsplash.com/photo-1492684223066-81342ee5ff30";

    const searchableText = [
        event.title,
        event.description,
        event.category,
        location
    ].join(" ").toLowerCase();

    return `

        <article
            class="event-card"
            data-category="${escapeHTML(event.category)}"
            data-search="${escapeHTML(searchableText)}"
        >

            <div class="event-image">

                <img
                    src="${escapeHTML(image)}"
                    alt="${escapeHTML(event.title)}"
                    loading="lazy"
                >

                <span class="event-category">
                    ${escapeHTML(category)}
                </span>

            </div>


            <div class="event-content">

                <div class="event-date">

                    <strong>${date.day}</strong>

                    <span>${date.month}</span>

                </div>


                <div>

                    <h3>${escapeHTML(event.title)}</h3>

                    <p>
                        ${escapeHTML(event.description)}
                    </p>

                    <span class="event-location">
                        ${escapeHTML(location)} · ${escapeHTML(eventFormat)}
                    </span>

                </div>

            </div>


            <div class="event-footer">

                <span>${formatPrice(event.ticket_price)}</span>

                <a href="event-details.html?event=${encodeURIComponent(event.id)}">
                    ↗
                </a>

            </div>

        </article>

    `;

}


// ======================================
// LOAD EVENTS FROM SUPABASE
// ======================================

async function loadEvents() {

    try {

        const { data, error } = await taventraSupabase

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

            .eq("status", "published")

            .order("event_date", { ascending: true });


        if (error) {
            throw error;
        }


        // If published events exist, display them.

        if (data && data.length > 0) {

            eventsGrid.innerHTML = data
                .map(event => createEventCard(event))
                .join("");

            if (demoNote) {
                demoNote.hidden = true;
            }

        }

        // If no published events exist,
        // the original sample events remain visible.

        filterEvents();


    } catch (error) {

        console.error("Error loading events:", error);

        // Keep sample events visible if Supabase
        // cannot be reached.

        filterEvents();

    }

}


// ======================================
// SEARCH AND CATEGORY FILTERING
// ======================================

function filterEvents() {

    const eventCards = document.querySelectorAll(".event-card");

    const searchTerm = searchInput.value.toLowerCase().trim();

    let visibleCount = 0;


    eventCards.forEach(card => {

        const category = card.dataset.category;

        const searchableText = (
            card.dataset.search + " " + card.textContent
        ).toLowerCase();


        const matchesCategory =
            selectedCategory === "all" ||
            category === selectedCategory;


        const matchesSearch =
            searchableText.includes(searchTerm);


        const shouldShow = matchesCategory && matchesSearch;


        card.hidden = !shouldShow;


        if (shouldShow) {
            visibleCount++;
        }

    });


    resultsCount.textContent =
        `${visibleCount} ${visibleCount === 1 ? "event" : "events"} found`;


    emptyState.hidden = visibleCount !== 0;

}


// ======================================
// CATEGORY BUTTONS
// ======================================

function updateActiveButton() {

    filterButtons.forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.filter === selectedCategory
        );

    });

}


filterButtons.forEach(button => {

    button.addEventListener("click", function () {

        selectedCategory = this.dataset.filter;

        updateActiveButton();

        filterEvents();

    });

});


// ======================================
// SEARCH BUTTON
// ======================================

searchButton.addEventListener("click", filterEvents);


searchInput.addEventListener("input", filterEvents);


searchInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
        filterEvents();
    }

});


// ======================================
// HOMEPAGE CATEGORY LINKS
// ======================================

const urlParams = new URLSearchParams(window.location.search);

const requestedCategory = urlParams.get("category");

const validCategories = [
    "all",
    "creative",
    "business",
    "faith",
    "learning"
];


if (validCategories.includes(requestedCategory)) {

    selectedCategory = requestedCategory;

}


updateActiveButton();


// ======================================
// START
// ======================================

loadEvents();