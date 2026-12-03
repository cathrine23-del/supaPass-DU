/* =========================================
   SUPAPASS DU
   MULTI-PAGE NAVIGATION + DATABASE
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const BASE = "/SupaPass-DU";

    /* =========================================
       GET HTML ELEMENTS
    ========================================= */

    const searchInput = document.getElementById("searchInput");
    const searchBtn = document.getElementById("searchBtn");
    const eventGrid = document.getElementById("eventsGrid");
    const emptyState = document.getElementById("emptyState");
    const eventDetailsContent = document.getElementById("eventDetailsContent");

    const categoryButtons = document.querySelectorAll(".category-card");
    const quickLinkButtons = document.querySelectorAll(".quick-link");

    const schoolFilter = document.getElementById("schoolFilter");
    const typeFilter = document.getElementById("typeFilter");
    const categoryFilter = document.getElementById("categoryFilter");

    const resetSearch = document.getElementById("resetSearch");
    const resetEmptyState = document.getElementById("resetEmptyState");

    /* VERTICAL SLIDE-OUT MENU DRAWER */
    const menuToggleBtn = document.getElementById("menuToggleBtn");
    const drawerCloseBtn = document.getElementById("drawerCloseBtn");
    const navDrawer = document.getElementById("navDrawer");
    const navDrawerBackdrop = document.getElementById("navDrawerBackdrop");

    let loadedEventsMap = {};

    /* =========================================
       HELPER: SAFELY DISPLAY TEXT
    ========================================= */

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (character) {
            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return characters[character];
        });
    }

    /* =========================================
       HELPER: FORMAT EVENT PRICE

       0 / 0.00 / empty = FREE
       Anything above 0 = KES amount
    ========================================= */

    function formatEventPrice(price) {

        const numericPrice = Number(price);

        if (!numericPrice || numericPrice <= 0) {
            return "FREE";
        }

        return `KES ${numericPrice.toLocaleString("en-KE", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        })}`;
    }

    /* =========================================
       HELPER: EVENT IMAGE URL
    ========================================= */

    function getEventImageUrl(imagePath) {

        if (!imagePath) {
            return "";
        }

        const cleanPath = String(imagePath).trim();

        if (!cleanPath) {
            return "";
        }

        if (
            cleanPath.startsWith("http://") ||
            cleanPath.startsWith("https://") ||
            cleanPath.startsWith("data:")
        ) {
            return cleanPath;
        }

        return `${BASE}/${cleanPath.replace(/^\/+/, "")}`;
    }

    /* =========================================
       VERTICAL MENU DRAWER CONTROLS
    ========================================= */

    function openMenuDrawer() {

        if (navDrawer) {
            navDrawer.classList.add("open");
            navDrawer.setAttribute("aria-hidden", "false");
        }

        if (navDrawerBackdrop) {
            navDrawerBackdrop.classList.add("open");
        }

        if (menuToggleBtn) {
            menuToggleBtn.setAttribute("aria-expanded", "true");
        }
    }

    function closeMenuDrawer() {

        if (navDrawer) {
            navDrawer.classList.remove("open");
            navDrawer.setAttribute("aria-hidden", "true");
        }

        if (navDrawerBackdrop) {
            navDrawerBackdrop.classList.remove("open");
        }

        if (menuToggleBtn) {
            menuToggleBtn.setAttribute("aria-expanded", "false");
        }
    }

    if (menuToggleBtn) {
        menuToggleBtn.addEventListener("click", openMenuDrawer);
    }

    if (drawerCloseBtn) {
        drawerCloseBtn.addEventListener("click", closeMenuDrawer);
    }

    if (navDrawerBackdrop) {
        navDrawerBackdrop.addEventListener("click", closeMenuDrawer);
    }

    /* =========================================
       APPLY QUERY PARAMS
    ========================================= */

    function applyUrlQueryFilters() {

        const params =
            new URLSearchParams(window.location.search);

        const q = params.get("q");
        const cat = params.get("category");

        if (q && searchInput) {
            searchInput.value = q;
        }

        if (cat && categoryFilter) {

            const matchingOption =
                Array.from(categoryFilter.options)
                    .find(opt =>
                        opt.value.trim().toLowerCase() ===
                        cat.trim().toLowerCase()
                    );

            if (matchingOption) {
                categoryFilter.value =
                    matchingOption.value;
            }
        }
    }

    /* =========================================
       LOAD EVENTS FROM DATABASE
    ========================================= */

    function loadEventsFromDatabase() {

        if (!eventGrid && !eventDetailsContent) {
            return;
        }

        applyUrlQueryFilters();

        fetch(`${BASE}/api/get_events.php`)
            .then(response => {

                if (!response.ok) {
                    throw new Error(
                        "Unable to retrieve events."
                    );
                }

                return response.json();
            })

            .then(data => {

                if (
                    !data.success ||
                    !Array.isArray(data.events)
                ) {

                    console.error(
                        "Could not load events:",
                        data.message
                    );

                    return;
                }

                loadedEventsMap = {};

                data.events.forEach(event => {

                    loadedEventsMap[
                        String(event.id)
                    ] = event;

                });

                /* EVENT DETAILS PAGE */

                if (eventDetailsContent) {

                    const params =
                        new URLSearchParams(
                            window.location.search
                        );

                    const eventId =
                        params.get("id");

                    renderEventDetailsPage(
                        eventId
                    );
                }

                /* EVENTS GRID */

                if (eventGrid) {

                    eventGrid.innerHTML = "";

                    if (data.events.length === 0) {

                        if (emptyState) {
                            emptyState.classList.remove(
                                "hidden"
                            );
                        }

                        return;
                    }

                    data.events.forEach(event => {

                        eventGrid.appendChild(
                            createEventCard(event)
                        );

                    });

                    filterEvents();
                }

            })

            .catch(error => {

                console.error(
                    "Error loading events:",
                    error
                );

                if (emptyState) {
                    emptyState.classList.remove(
                        "hidden"
                    );
                }

            });
    }

    /* =========================================
       RENDER EVENT DETAILS PAGE
    ========================================= */

    function renderEventDetailsPage(eventId) {

        if (!eventDetailsContent) {
            return;
        }

        const eventData =
            loadedEventsMap[String(eventId)];

        if (!eventData) {

            eventDetailsContent.innerHTML = `

                <div
                    class="dashboard-body"
                    style="
                        text-align: center;
                        padding: 48px 24px;
                    "
                >

                    <h3>Event not found</h3>

                    <p
                        style="
                            margin: 10px 0 20px;
                            color: var(--muted);
                        "
                    >
                        The event you selected could not be found.
                    </p>

                    <a
                        href="${BASE}/events/events.html"
                        class="btn btn-primary"
                    >

                        <i class="fa-solid fa-calendar-days"></i>

                        Browse All Events

                    </a>

                </div>

            `;

            return;
        }

        const imageUrl =
            getEventImageUrl(
                eventData.event_image
            );

        const imageSection =
            imageUrl
                ? `

                    <div
                        style="
                            width: 100%;
                            max-height: 420px;
                            overflow: hidden;
                            border-radius: 18px;
                            margin-bottom: 24px;
                            background: #eef5f9;
                        "
                    >

                        <img
                            src="${escapeHTML(imageUrl)}"
                            alt="${escapeHTML(
                                eventData.title ||
                                "Event banner"
                            )}"
                            style="
                                width: 100%;
                                height: 100%;
                                max-height: 420px;
                                object-fit: cover;
                                display: block;
                            "
                            onerror="this.parentElement.style.display='none';"
                        >

                    </div>

                `
                : "";

        const eventPrice =
            formatEventPrice(
                eventData.price
            );

        const numericPrice =
            Number(eventData.price || 0);

        const buttonText =
            numericPrice > 0
                ? `Pay ${escapeHTML(eventPrice)}`
                : "Get Free Ticket";

        eventDetailsContent.innerHTML = `

            <div class="dashboard-hero">

                <div>

                    <span class="event-category">

                        ${escapeHTML(
                            eventData.category ||
                            "Campus Event"
                        )}

                    </span>

                    <h1>

                        ${escapeHTML(
                            eventData.title ||
                            "Untitled Event"
                        )}

                    </h1>

                    <p>

                        ${escapeHTML(
                            eventData.school_faculty ||
                            "Daystar University"
                        )}

                    </p>

                </div>

                <button
                    type="button"
                    class="btn btn-light book-btn"
                    data-event-id="${escapeHTML(
                        eventData.id
                    )}"
                >

                    <i class="fa-solid fa-ticket"></i>

                    ${buttonText}

                </button>

            </div>

            <div class="dashboard-body">

                ${imageSection}

                <div
                    style="
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        gap: 15px;
                        flex-wrap: wrap;
                        margin-bottom: 20px;
                    "
                >

                    <div>

                        <h3 style="margin-bottom: 5px;">
                            About This Event
                        </h3>

                        <p
                            style="
                                margin-top: 8px;
                                color: var(--muted);
                            "
                        >

                            ${escapeHTML(
                                eventData.description ||
                                "Join us for this exciting Daystar University event."
                            )}

                        </p>

                    </div>

                    <div
                        style="
                            background: #e8f7fd;
                            color: #1679a6;
                            padding: 10px 16px;
                            border-radius: 30px;
                            font-weight: 800;
                            white-space: nowrap;
                        "
                    >

                        <i class="fa-solid fa-tag"></i>

                        ${escapeHTML(eventPrice)}

                    </div>

                </div>

                <div class="dashboard-specs">

                    <div class="spec-box">

                        <small>Date</small>

                        <strong>
                            ${escapeHTML(
                                eventData.event_date ||
                                "Date TBA"
                            )}
                        </strong>

                    </div>

                    <div class="spec-box">

                        <small>Time</small>

                        <strong>
                            ${escapeHTML(
                                eventData.event_time ||
                                "Time TBA"
                            )}
                        </strong>

                    </div>

                    <div class="spec-box">

                        <small>Venue</small>

                        <strong>
                            ${escapeHTML(
                                eventData.venue ||
                                "Venue TBA"
                            )}
                        </strong>

                    </div>

                    <div class="spec-box">

                        <small>Event Type</small>

                        <strong>
                            ${escapeHTML(
                                eventData.event_type ||
                                "General"
                            )}
                        </strong>

                    </div>

                </div>

                <button
                    type="button"
                    class="btn btn-primary book-btn"
                    data-event-id="${escapeHTML(
                        eventData.id
                    )}"
                >

                    <i class="fa-solid fa-ticket"></i>

                    ${buttonText}

                </button>

            </div>

        `;
    }

    /* =========================================
       CREATE EVENT CARD
    ========================================= */

    function createEventCard(event) {

        const article =
            document.createElement("article");

        article.className =
            "event-card";

        article.dataset.eventId =
            event.id || "";

        article.dataset.category =
            (event.category || "").trim();

        article.dataset.school =
            (event.school_faculty || "").trim();

        article.dataset.type =
            (event.event_type || "").trim();

        let icon =
            "fa-calendar-days";

        let imageClass =
            "tech";

        switch (
            (event.category || "").trim()
        ) {

            case "Entertainment":

                icon = "fa-music";
                imageClass = "entertainment";

                break;

            case "Academic":
            case "Workshop":

                icon = "fa-graduation-cap";
                imageClass = "academic";

                break;

            case "Dinner":

                icon = "fa-utensils";
                imageClass = "social";

                break;

            case "Sports":

                icon = "fa-futbol";
                imageClass = "sports";

                break;

            case "Faith":

                icon = "fa-church";
                imageClass = "faith";

                break;

            case "Social":

                icon = "fa-users";
                imageClass = "social";

                break;
        }

        /* =========================================
           DATE
        ========================================= */

        let day = "";
        let month = "";

        if (event.event_date) {

            const eventDate =
                new Date(
                    event.event_date +
                    "T00:00:00"
                );

            if (!isNaN(
                eventDate.getTime()
            )) {

                day =
                    eventDate.getDate();

                month =
                    eventDate.toLocaleString(
                        "en-US",
                        {
                            month: "short"
                        }
                    );
            }
        }

        /* =========================================
           TIME
        ========================================= */

        let formattedTime =
            "Time TBA";

        if (event.event_time) {

            const timeParts =
                event.event_time.split(":");

            let hour =
                parseInt(
                    timeParts[0],
                    10
                );

            const minutes =
                timeParts[1] ||
                "00";

            if (!isNaN(hour)) {

                const period =
                    hour >= 12
                        ? "PM"
                        : "AM";

                if (hour > 12) {
                    hour -= 12;
                }

                if (hour === 0) {
                    hour = 12;
                }

                formattedTime =
                    `${hour}:${minutes} ${period}`;
            }
        }

        /* =========================================
           PRICE
        ========================================= */

        const eventPrice =
            formatEventPrice(
                event.price
            );

        const numericPrice =
            Number(event.price || 0);

        const bookingButtonText =
            numericPrice > 0
                ? `Pay ${eventPrice}`
                : "Get Free Ticket";

        /* =========================================
           EVENT IMAGE
        ========================================= */

        const imageUrl =
            getEventImageUrl(
                event.event_image
            );

        let eventImageHTML =
            "";

        if (imageUrl) {

            eventImageHTML = `

                <img
                    src="${escapeHTML(imageUrl)}"
                    alt="${escapeHTML(
                        event.title ||
                        "Event banner"
                    )}"
                    class="event-banner-image"
                    onerror="
                        this.style.display='none';
                        this.nextElementSibling.style.display='flex';
                    "
                >

                <div
                    class="event-image-fallback ${imageClass}"
                    style="display:none;"
                >

                    <span class="pill">
                        ${escapeHTML(
                            event.category ||
                            "Event"
                        )}
                    </span>

                    <i
                        class="fa-solid ${icon} big-event-icon"
                    ></i>

                </div>

            `;

        } else {

            eventImageHTML = `

                <div
                    class="event-image-fallback ${imageClass}"
                >

                    <span class="pill">

                        ${escapeHTML(
                            event.category ||
                            "Event"
                        )}

                    </span>

                    <button
                        class="save-btn icon-btn"
                        aria-label="Save event"
                        type="button"
                    >

                        <i class="fa-regular fa-heart"></i>

                    </button>

                    <i
                        class="fa-solid ${icon} big-event-icon"
                    ></i>

                </div>

            `;
        }

        article.innerHTML = `

            <div class="event-image ${imageClass}">

                ${eventImageHTML}

                ${
                    imageUrl
                        ? `

                            <span class="pill">

                                ${escapeHTML(
                                    event.category ||
                                    "Event"
                                )}

                            </span>

                            <button
                                class="save-btn icon-btn"
                                aria-label="Save event"
                                type="button"
                            >

                                <i class="fa-regular fa-heart"></i>

                            </button>

                          `
                        : ""
                }

            </div>

            <div class="event-content">

                <div class="date-box">

                    <strong>
                        ${escapeHTML(day)}
                    </strong>

                    <span>
                        ${escapeHTML(month)}
                    </span>

                </div>

                <div class="event-info">

                    <h3>

                        ${escapeHTML(
                            event.title ||
                            "Untitled Event"
                        )}

                    </h3>

                    <p>

                        ${escapeHTML(
                            event.description ||
                            "Join us for this exciting Daystar event."
                        )}

                    </p>

                    <div class="event-meta">

                        <span>

                            <i class="fa-regular fa-clock"></i>

                            ${escapeHTML(
                                formattedTime
                            )}

                        </span>

                        <span>

                            <i class="fa-solid fa-location-dot"></i>

                            ${escapeHTML(
                                event.venue ||
                                "Venue TBA"
                            )}

                        </span>

                    </div>

                    <div class="event-bottom">

                        <span class="price">

                            ${escapeHTML(
                                eventPrice
                            )}

                        </span>

                        <button
                            class="book-btn btn btn-primary"
                            type="button"
                            data-event-id="${escapeHTML(
                                event.id
                            )}"
                        >

                            <i class="fa-solid fa-ticket"></i>

                            ${escapeHTML(
                                bookingButtonText
                            )}

                        </button>

                    </div>

                </div>

            </div>

        `;

        return article;
    }

    /* =========================================
       CARD CLICK -> EVENT DETAILS
    ========================================= */

    document.addEventListener(
        "click",
        function (event) {

            if (
                event.target.closest(".book-btn") ||
                event.target.closest(".save-btn")
            ) {
                return;
            }

            const card =
                event.target.closest(
                    ".event-card"
                );

            if (
                card &&
                card.dataset.eventId
            ) {

                window.location.href =
                    `${BASE}/events/events.html?id=${encodeURIComponent(
                        card.dataset.eventId
                    )}`;
            }
        }
    );

    /* =========================================
       FILTER EVENTS
    ========================================= */

    function filterEvents() {

        if (!eventGrid) {
            return;
        }

        const norm =
            val =>
                String(val ?? "")
                    .trim()
                    .toLowerCase();

        const selectedSchool =
            schoolFilter
                ? schoolFilter.value
                : "All";

        const selectedType =
            typeFilter
                ? typeFilter.value
                : "All";

        const selectedCategory =
            categoryFilter
                ? categoryFilter.value
                : "All";

        const searchTerm =
            searchInput
                ? norm(searchInput.value)
                : "";

        const cards =
            document.querySelectorAll(
                ".event-card"
            );

        let visibleCount =
            0;

        cards.forEach(card => {

            const school =
                card.dataset.school ||
                "";

            const type =
                card.dataset.type ||
                "";

            const category =
                card.dataset.category ||
                "";

            const cardText =
                norm(card.textContent);

            const matchesSchool =
                norm(selectedSchool) === "all" ||
                norm(school) ===
                    norm(selectedSchool);

            const matchesType =
                norm(selectedType) === "all" ||
                norm(type) ===
                    norm(selectedType);

            const matchesCategory =
                norm(selectedCategory) === "all" ||
                norm(category) ===
                    norm(selectedCategory);

            const matchesSearch =
                searchTerm === "" ||
                cardText.includes(searchTerm);

            const shouldDisplay =
                matchesSchool &&
                matchesType &&
                matchesCategory &&
                matchesSearch;

            card.style.display =
                shouldDisplay
                    ? ""
                    : "none";

            if (shouldDisplay) {
                visibleCount++;
            }

        });

        if (emptyState) {

            emptyState.classList.toggle(
                "hidden",
                visibleCount > 0
            );

        }
    }

    [
        schoolFilter,
        typeFilter,
        categoryFilter
    ].forEach(filter => {

        if (filter) {

            filter.addEventListener(
                "change",
                filterEvents
            );

        }

    });

    /* =========================================
       SEARCH
    ========================================= */

    function performSearch(event) {

        if (event) {
            event.preventDefault();
        }

        const query =
            searchInput
                ? searchInput.value.trim()
                : "";

        if (eventGrid) {

            filterEvents();

            return;
        }

        const targetUrl =
            query
                ? `${BASE}/events/events.html?q=${encodeURIComponent(
                    query
                )}`
                : `${BASE}/events/events.html`;

        window.location.href =
            targetUrl;
    }

    if (searchBtn) {

        searchBtn.addEventListener(
            "click",
            performSearch
        );

    }

    if (searchInput) {

        if (eventGrid) {

            searchInput.addEventListener(
                "input",
                filterEvents
            );

        }

        searchInput.addEventListener(
            "keydown",
            function (event) {

                if (event.key === "Enter") {

                    event.preventDefault();

                    performSearch(event);

                }

            }
        );

    }

    /* =========================================
       CATEGORY & QUICK LINKS
    ========================================= */

    function goToCategoryEvents(
        categoryName
    ) {

        if (!categoryName) {
            return;
        }

        if (
            eventGrid &&
            categoryFilter
        ) {

            categoryFilter.value =
                categoryName;

            if (schoolFilter) {
                schoolFilter.value =
                    "All";
            }

            if (typeFilter) {
                typeFilter.value =
                    "All";
            }

            filterEvents();

            return;
        }

        window.location.href =
            `${BASE}/events/events.html?category=${encodeURIComponent(
                categoryName
            )}`;
    }

    categoryButtons.forEach(
        category => {

            category.addEventListener(
                "click",
                function (event) {

                    event.preventDefault();

                    goToCategoryEvents(
                        this.dataset.category
                    );

                }
            );

        }
    );

    quickLinkButtons.forEach(
        link => {

            link.addEventListener(
                "click",
                function (event) {

                    event.preventDefault();

                    goToCategoryEvents(
                        this.dataset.category
                    );

                }
            );

        }
    );

    /* =========================================
       RESET FILTERS
    ========================================= */

    function resetAllFilters(event) {

        if (event) {
            event.preventDefault();
        }

        if (searchInput) {
            searchInput.value = "";
        }

        if (schoolFilter) {
            schoolFilter.value = "All";
        }

        if (typeFilter) {
            typeFilter.value = "All";
        }

        if (categoryFilter) {
            categoryFilter.value = "All";
        }

        filterEvents();
    }

    if (resetSearch) {
        resetSearch.addEventListener(
            "click",
            resetAllFilters
        );
    }

    if (resetEmptyState) {
        resetEmptyState.addEventListener(
            "click",
            resetAllFilters
        );
    }

    /* =========================================
       AUTH / ORGANIZER BUTTONS
    ========================================= */

    const loginBtn =
        document.getElementById(
            "loginBtn"
        );

    if (loginBtn) {

        loginBtn.addEventListener(
            "click",
            function (e) {

                e.preventDefault();

                window.location.href =
                    `${BASE}/auth/auth.html`;

            }
        );

    }

    [
        "organizerBtn",
        "organizerCta"
    ].forEach(id => {

        const btn =
            document.getElementById(id);

        if (btn) {

            btn.addEventListener(
                "click",
                function (e) {

                    e.preventDefault();

                    window.location.href =
                        `${BASE}/organizer/organizer.html`;

                }
            );

        }

    });

    /* =========================================
       SAVE / HEART BUTTON
    ========================================= */

    document.addEventListener(
        "click",
        function (event) {

            const saveButton =
                event.target.closest(
                    ".save-btn"
                );

            if (!saveButton) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            const icon =
                saveButton.querySelector(
                    "i"
                );

            if (icon) {

                icon.classList.toggle(
                    "fa-regular"
                );

                icon.classList.toggle(
                    "fa-solid"
                );

                saveButton.setAttribute(
                    "aria-label",
                    icon.classList.contains(
                        "fa-solid"
                    )
                        ? "Remove saved event"
                        : "Save event"
                );

            }

        }
    );

    /* =========================================
       BOOK TICKET BUTTON
    ========================================= */

    document.addEventListener(
        "click",
        function (event) {

            const bookButton =
                event.target.closest(
                    ".book-btn"
                );

            if (!bookButton) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            const eventId =
                bookButton.dataset.eventId ||
                "";

            showBookingForm(
                eventId
            );

        }
    );

    /* =========================================
       SHOW BOOKING / PAYMENT FORM
    ========================================= */

    function showBookingForm(eventId) {

        const modalRoot =
            document.getElementById(
                "modalRoot"
            );

        if (!modalRoot) {

            alert(
                "Booking system is unavailable."
            );

            return;
        }

        const eventData =
            loadedEventsMap[
                String(eventId)
            ];

        if (!eventData) {

            alert(
                "Event information could not be found."
            );

            return;
        }

        const numericPrice =
            Number(
                eventData.price || 0
            );

        const isPaidEvent =
            numericPrice > 0;

        const eventPrice =
            formatEventPrice(
                numericPrice
            );

        modalRoot.innerHTML = `

            <div class="modal-overlay">

                <div class="modal">

                    <button
                        class="modal-close"
                        type="button"
                        aria-label="Close booking form"
                    >

                        <i class="fa-solid fa-xmark"></i>

                    </button>

                    <div class="modal-icon">

                        <i class="fa-solid ${
                            isPaidEvent
                                ? "fa-mobile-screen-button"
                                : "fa-ticket"
                        }"></i>

                    </div>

                    <h2>

                        ${
                            isPaidEvent
                                ? "Get Your Ticket"
                                : "Book Your Free Ticket"
                        }

                    </h2>

                    <p>

                        ${
                            isPaidEvent
                                ? "Complete the payment details below to reserve your place."
                                : "Enter your details to reserve your place at this event."
                        }

                    </p>

                    <!-- TICKET PRICE -->

                    <div
                        style="
                            margin: 15px 0 20px;
                            padding: 14px 15px;
                            background: #f5f9fc;
                            border-radius: 10px;
                            text-align: center;
                            border: 1px solid #e2edf4;
                        "
                    >

                        <span
                            style="
                                font-size: 11px;
                                color: #718096;
                                text-transform: uppercase;
                                letter-spacing: .5px;
                            "
                        >
                            Ticket Price
                        </span>

                        <strong
                            style="
                                display: block;
                                margin-top: 5px;
                                color: #102a43;
                                font-size: 20px;
                            "
                        >

                            ${escapeHTML(
                                eventPrice
                            )}

                        </strong>

                    </div>

                    <form id="bookingForm">

                        <div class="form-group">

                            <label for="studentName">
                                Full Name
                            </label>

                            <input
                                type="text"
                                id="studentName"
                                required
                                maxlength="100"
                                placeholder="Enter your name"
                            >

                        </div>

                        <div class="form-group">

                            <label for="studentEmail">
                                Email Address
                            </label>

                            <input
                                type="email"
                                id="studentEmail"
                                required
                                maxlength="150"
                                placeholder="Enter your email"
                            >

                        </div>

                        ${
                            isPaidEvent
                                ? `

                                    <div class="form-group">

                                        <label for="mpesaPhone">

                                            M-PESA Phone Number

                                        </label>

                                        <input
                                            type="tel"
                                            id="mpesaPhone"
                                            required
                                            maxlength="13"
                                            placeholder="07XXXXXXXX"
                                        >

                                        <small
                                            style="
                                                display:block;
                                                margin-top:6px;
                                                color:#718096;
                                                font-size:12px;
                                            "
                                        >

                                            A payment request will be sent to this number.

                                        </small>

                                    </div>

                                  `
                                : ""
                        }

                        <input
                            type="hidden"
                            id="bookingEventId"
                            value="${escapeHTML(
                                eventId
                            )}"
                        >

                        <button
                            type="submit"
                            class="btn btn-primary"
                            id="bookingSubmitBtn"
                        >

                            <i class="fa-solid ${
                                isPaidEvent
                                    ? "fa-mobile-screen-button"
                                    : "fa-ticket"
                            }"></i>

                            ${
                                isPaidEvent
                                    ? `Pay ${escapeHTML(
                                        eventPrice
                                    )}`
                                    : "Get Free Ticket"
                            }

                        </button>

                    </form>

                    <div
                        id="bookingMessage"
                        class="form-message"
                    ></div>

                </div>

            </div>

        `;

        /* CLOSE BUTTON */

        const closeButton =
            modalRoot.querySelector(
                ".modal-close"
            );

        if (closeButton) {

            closeButton.addEventListener(
                "click",
                function () {

                    modalRoot.innerHTML =
                        "";

                }
            );

        }

        /* SUBMIT FORM */

        const bookingForm =
            modalRoot.querySelector(
                "#bookingForm"
            );

        if (bookingForm) {

            bookingForm.addEventListener(
                "submit",
                function (event) {

                    event.preventDefault();

                    submitBooking();

                }
            );

        }
    }

    /* =========================================
       GET EVENT CARD
    ========================================= */

    function getEventCard(eventId) {

        const buttons =
            document.querySelectorAll(
                ".book-btn"
            );

        for (
            const button of buttons
        ) {

            if (
                button.dataset.eventId ===
                String(eventId)
            ) {

                return button.closest(
                    ".event-card"
                );

            }

        }

        return null;
    }

    /* =========================================
       GET EVENT TITLE
    ========================================= */

    function getEventTitle(eventId) {

        if (
            loadedEventsMap[
                String(eventId)
            ]?.title
        ) {

            return loadedEventsMap[
                String(eventId)
            ].title;

        }

        const card =
            getEventCard(eventId);

        const title =
            card
                ? card.querySelector("h3")
                : null;

        return title
            ? title.textContent.trim()
            : "SupaPass DU Event";
    }

    /* =========================================
       GET EVENT DATE
    ========================================= */

    function getEventDate(eventId) {

        if (
            loadedEventsMap[
                String(eventId)
            ]?.event_date
        ) {

            return loadedEventsMap[
                String(eventId)
            ].event_date;

        }

        const card =
            getEventCard(eventId);

        if (!card) {
            return "Date TBA";
        }

        const day =
            card.querySelector(
                ".date-box strong"
            );

        const month =
            card.querySelector(
                ".date-box span"
            );

        if (!day || !month) {
            return "Date TBA";
        }

        return `${day.textContent.trim()} ${month.textContent.trim()}`;
    }

    /* =========================================
       GET EVENT TIME
    ========================================= */

    function getEventTime(eventId) {

        if (
            loadedEventsMap[
                String(eventId)
            ]?.event_time
        ) {

            return loadedEventsMap[
                String(eventId)
            ].event_time;

        }

        const card =
            getEventCard(eventId);

        if (!card) {
            return "Time TBA";
        }

        const time =
            card.querySelector(
                ".event-meta span"
            );

        if (!time) {
            return "Time TBA";
        }

        return time.textContent
            .replace(/\s+/g, " ")
            .trim();
    }

    /* =========================================
       GET EVENT VENUE
    ========================================= */

    function getEventVenue(eventId) {

        if (
            loadedEventsMap[
                String(eventId)
            ]?.venue
        ) {

            return loadedEventsMap[
                String(eventId)
            ].venue;

        }

        const card =
            getEventCard(eventId);

        if (!card) {
            return "Venue TBA";
        }

        const venue =
            card.querySelectorAll(
                ".event-meta span"
            )[1];

        if (!venue) {
            return "Venue TBA";
        }

        return venue.textContent
            .replace(/\s+/g, " ")
            .trim();
    }

    /* =========================================
       GET EVENT PRICE
    ========================================= */

    function getEventPrice(eventId) {

        if (
            loadedEventsMap[
                String(eventId)
            ]?.price !== undefined
        ) {

            return formatEventPrice(
                loadedEventsMap[
                    String(eventId)
                ].price
            );

        }

        return "FREE";
    }

    /* =========================================
       GET LOGGED-IN USER NAME
    ========================================= */

    function getLoggedInUserName() {

        try {

            const user =
                JSON.parse(
                    localStorage.getItem(
                        "supaPassUser"
                    )
                );

            return user?.name ||
                "Student";

        } catch (error) {

            return "Student";

        }
    }

    /* =========================================
       GET LOGGED-IN USER EMAIL
    ========================================= */

    function getLoggedInUserEmail() {

        try {

            const user =
                JSON.parse(
                    localStorage.getItem(
                        "supaPassUser"
                    )
                );

            return user?.email ||
                "";

        } catch (error) {

            return "";

        }
    }

    /* =========================================
       VALIDATE KENYAN PHONE
    ========================================= */

    function isValidMpesaPhone(phone) {

        const cleaned =
            phone.replace(
                /\s+/g,
                ""
            );

        return (
            /^(07|01)\d{8}$/.test(
                cleaned
            ) ||
            /^\+254(7|1)\d{8}$/.test(
                cleaned
            ) ||
            /^254(7|1)\d{8}$/.test(
                cleaned
            )
        );
    }

    /* =========================================
       SUBMIT BOOKING
    ========================================= */

    function submitBooking() {

        const nameInput =
            document.getElementById(
                "studentName"
            );

        const emailInput =
            document.getElementById(
                "studentEmail"
            );

        const phoneInput =
            document.getElementById(
                "mpesaPhone"
            );

        const eventIdInput =
            document.getElementById(
                "bookingEventId"
            );

        const message =
            document.getElementById(
                "bookingMessage"
            );

        if (
            !nameInput ||
            !emailInput ||
            !eventIdInput ||
            !message
        ) {

            alert(
                "The booking form could not be loaded correctly."
            );

            return;
        }

        const name =
            nameInput.value.trim();

        const email =
            emailInput.value.trim();

        const eventId =
            eventIdInput.value;

        const eventData =
            loadedEventsMap[
                String(eventId)
            ];

        if (
            !name ||
            !email ||
            !eventId
        ) {

            message.innerHTML = `

                <i class="fa-solid fa-circle-exclamation"></i>

                Please fill in all required fields.

            `;

            return;
        }

        /* =========================================
           CHECK LOGIN
        ========================================= */

        let loggedInUser =
            null;

        try {

            loggedInUser =
                JSON.parse(
                    localStorage.getItem(
                        "supaPassUser"
                    )
                );

        } catch (error) {

            console.error(
                "Could not read login information:",
                error
            );

        }

        if (
            !loggedInUser ||
            !loggedInUser.id
        ) {

            alert(
                "Please sign in before booking an event."
            );

            window.location.href =
                `${BASE}/auth/auth.html`;

            return;
        }

        /* =========================================
           CHECK EVENT PRICE
        ========================================= */

        const numericPrice =
            Number(
                eventData?.price ||
                0
            );

        const isPaidEvent =
            numericPrice > 0;

        /* =========================================
           FREE EVENT
        ========================================= */

        if (!isPaidEvent) {

            processBooking({

                userId:
                    loggedInUser.id,

                eventId:
                    eventId,

                paymentStatus:
                    "FREE",

                paymentPhone:
                    "",

                transactionReference:
                    ""

            });

            return;
        }

        /* =========================================
           PAID EVENT
        ========================================= */

        if (!phoneInput) {

            message.innerHTML = `

                <i class="fa-solid fa-circle-exclamation"></i>

                Please enter your M-PESA phone number.

            `;

            return;
        }

        const phone =
            phoneInput.value.trim();

        if (!isValidMpesaPhone(phone)) {

            message.innerHTML = `

                <i class="fa-solid fa-circle-exclamation"></i>

                Enter a valid Kenyan M-PESA number,
                e.g. 0712345678.

            `;

            return;
        }

        /* =========================================
           START DEMO PAYMENT
        ========================================= */

        showPaymentProcessing(
            loggedInUser.id,
            eventId,
            phone,
            numericPrice
        );
    }

    /* =========================================
       SHOW PAYMENT PROCESSING
    ========================================= */

    function showPaymentProcessing(
        userId,
        eventId,
        phone,
        amount
    ) {

        const modalRoot =
            document.getElementById(
                "modalRoot"
            );

        if (!modalRoot) {
            return;
        }

        modalRoot.innerHTML = `

            <div class="modal-overlay">

                <div class="modal">

                    <div
                        class="modal-icon"
                        style="
                            background:#e8f7fd;
                            color:#25aae1;
                        "
                    >

                        <i
                            class="fa-solid fa-mobile-screen-button"
                        ></i>

                    </div>

                    <h2>
                        M-PESA Payment
                    </h2>

                    <p>

                        Payment request sent to

                        <strong>
                            ${escapeHTML(phone)}
                        </strong>

                    </p>

                    <div
                        style="
                            margin:20px 0;
                            padding:18px;
                            background:#f5f9fc;
                            border-radius:14px;
                            text-align:center;
                        "
                    >

                        <div
                            style="
                                font-size:12px;
                                color:#718096;
                                text-transform:uppercase;
                            "
                        >
                            Amount
                        </div>

                        <div
                            style="
                                font-size:28px;
                                font-weight:800;
                                color:#102a43;
                                margin-top:5px;
                            "
                        >

                            KES ${amount.toLocaleString(
                                "en-KE"
                            )}

                        </div>

                    </div>

                    <div
                        style="
                            padding:15px;
                            border-radius:12px;
                            background:#fff8e6;
                            color:#8a6500;
                            font-size:13px;
                            line-height:1.6;
                        "
                    >

                        <i
                            class="fa-solid fa-mobile-screen-button"
                        ></i>

                        <strong>
                            Demo payment
                        </strong>

                        <br>

                        For this presentation prototype,
                        the M-PESA payment step is simulated.

                    </div>

                    <div
                        style="
                            margin-top:22px;
                            color:#718096;
                            font-size:13px;
                        "
                    >

                        <i
                            class="fa-solid fa-spinner fa-spin"
                        ></i>

                        Processing payment...

                    </div>

                </div>

            </div>

        `;

        /*
         * Demo payment processing.
         *
         * In production this step would be replaced
         * by a real M-PESA STK Push + callback.
         */

        setTimeout(
            function () {

                const transactionReference =
                    "SUPA" +
                    Date.now()
                        .toString()
                        .slice(-8);

                processBooking({

                    userId:
                        userId,

                    eventId:
                        eventId,

                    paymentStatus:
                        "PAID",

                    paymentPhone:
                        phone,

                    transactionReference:
                        transactionReference

                });

            },
            2500
        );
    }

    /* =========================================
       SEND BOOKING TO PHP
    ========================================= */

    function processBooking(data) {

        const message =
            document.getElementById(
                "bookingMessage"
            );

        const submitButton =
            document.getElementById(
                "bookingSubmitBtn"
            );

        if (message) {

            message.innerHTML = `

                <i
                    class="fa-solid fa-spinner fa-spin"
                ></i>

                ${
                    data.paymentStatus === "PAID"
                        ? "Confirming payment and generating your ticket..."
                        : "Booking your ticket..."
                }

            `;

        }

        if (submitButton) {
            submitButton.disabled = true;
        }

        const formData =
            new URLSearchParams();

        formData.append(
            "user_id",
            data.userId
        );

        formData.append(
            "event_id",
            data.eventId
        );

        formData.append(
            "payment_status",
            data.paymentStatus
        );

        formData.append(
            "payment_phone",
            data.paymentPhone ||
            ""
        );

        formData.append(
            "transaction_reference",
            data.transactionReference ||
            ""
        );

        fetch(
            `${BASE}/api/book_event.php`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/x-www-form-urlencoded"
                },

                body:
                    formData.toString()
            }
        )

        .then(response => {

            if (!response.ok) {

                throw new Error(
                    "Server returned an error."
                );

            }

            return response.json();

        })

        .then(result => {

            if (result.success) {

                showBookingSuccess({

                    ...result,

                    student_name:
                        getLoggedInUserName(),

                    student_email:
                        getLoggedInUserEmail(),

                    event_title:
                        getEventTitle(
                            data.eventId
                        ),

                    event_date:
                        getEventDate(
                            data.eventId
                        ),

                    event_time:
                        getEventTime(
                            data.eventId
                        ),

                    event_venue:
                        getEventVenue(
                            data.eventId
                        ),

                    event_price:
                        getEventPrice(
                            data.eventId
                        )

                });

            } else {

                if (message) {

                    message.innerHTML = `

                        <i
                            class="fa-solid fa-circle-exclamation"
                        ></i>

                        ${escapeHTML(
                            result.message ||
                            "Booking failed."
                        )}

                    `;

                }

                if (submitButton) {
                    submitButton.disabled = false;
                }

            }

        })

        .catch(error => {

            console.error(
                "Booking error:",
                error
            );

            if (message) {

                message.innerHTML = `

                    <i
                        class="fa-solid fa-circle-exclamation"
                    ></i>

                    Something went wrong while processing
                    your booking.

                `;

            }

            if (submitButton) {
                submitButton.disabled = false;
            }

        });
    }

    /* =========================================
       BOOKING SUCCESS - DIGITAL TICKET
    ========================================= */

    function showBookingSuccess(data) {

        const modalRoot =
            document.getElementById(
                "modalRoot"
            );

        if (!modalRoot) {
            return;
        }

        const ticketNumber =
            escapeHTML(
                data.ticket_number ||
                "Generated"
            );

        const studentName =
            escapeHTML(
                data.student_name ||
                "Student"
            );

        const eventTitle =
            escapeHTML(
                data.event_title ||
                "SupaPass DU Event"
            );

        const eventDate =
            escapeHTML(
                data.event_date ||
                "Date TBA"
            );

        const eventTime =
            escapeHTML(
                data.event_time ||
                "Time TBA"
            );

        const eventVenue =
            escapeHTML(
                data.event_venue ||
                "Venue TBA"
            );

        const eventPrice =
            escapeHTML(
                data.event_price ||
                "FREE"
            );

        /* =========================================
           PAYMENT STATUS
        ========================================= */

        const paymentStatus =
            String(
                data.payment_status ||
                "FREE"
            ).toUpperCase();

        const isPaid =
            paymentStatus === "PAID";

        const statusLabel =
            isPaid
                ? "PAID"
                : "FREE";

        const statusIcon =
            isPaid
                ? "fa-circle-check"
                : "fa-ticket";

        const statusBackground =
            isPaid
                ? "#e8f7fd"
                : "#eef7ed";

        const statusColor =
            isPaid
                ? "#1679a6"
                : "#3f7d45";

        modalRoot.innerHTML = `

            <div class="modal-overlay">

                <div class="modal ticket-modal">

                    <div
                        class="modal-icon"
                        style="
                            background:${isPaid
                                ? "#e8f7fd"
                                : "#eef7ed"};
                            color:${isPaid
                                ? "#25aae1"
                                : "#4f8a54"};
                        "
                    >

                        <i
                            class="fa-solid fa-circle-check"
                        ></i>

                    </div>

                    <h2>
                        ${
                            isPaid
                                ? "Payment Successful!"
                                : "Booking Confirmed!"
                        }
                    </h2>

                    <p>

                        ${
                            isPaid
                                ? "Your payment has been recorded and your ticket has been generated."
                                : "Your free ticket has been successfully reserved."
                        }

                    </p>

                    <div
                        id="digitalTicket"
                        style="
                            background:#ffffff;
                            border:1px solid #dbe7f0;
                            border-radius:18px;
                            overflow:hidden;
                            margin-top:20px;
                            text-align:left;
                            box-shadow:0 10px 30px rgba(16,42,67,0.10);
                        "
                    >

                        <!-- TICKET HEADER -->

                        <div
                            style="
                                background:#102a43;
                                color:white;
                                padding:20px;
                                display:flex;
                                justify-content:space-between;
                                align-items:center;
                                gap:15px;
                            "
                        >

                            <div>

                                <div
                                    style="
                                        font-size:22px;
                                        font-weight:800;
                                    "
                                >
                                    SUPAPASS DU
                                </div>

                                <div
                                    style="
                                        font-size:12px;
                                        opacity:0.85;
                                        margin-top:4px;
                                    "
                                >
                                    Your campus. Your events. Your pass.
                                </div>

                            </div>

                            <i
                                class="fa-solid fa-ticket"
                                style="
                                    font-size:28px;
                                    color:#25aae1;
                                "
                            ></i>

                        </div>

                        <div style="padding:22px;">

                            <div
                                style="
                                    font-size:11px;
                                    color:#718096;
                                    text-transform:uppercase;
                                "
                            >
                                Event
                            </div>

                            <h3
                                style="
                                    margin:6px 0 18px;
                                    color:#102a43;
                                    font-size:21px;
                                "
                            >

                                ${eventTitle}

                            </h3>

                            <div
                                style="
                                    display:grid;
                                    grid-template-columns:1fr 1fr;
                                    gap:18px;
                                "
                            >

                                <div>

                                    <div
                                        style="
                                            font-size:11px;
                                            color:#718096;
                                            text-transform:uppercase;
                                        "
                                    >
                                        Date
                                    </div>

                                    <strong
                                        style="
                                            display:block;
                                            margin-top:5px;
                                            color:#102a43;
                                        "
                                    >

                                        ${eventDate}

                                    </strong>

                                </div>

                                <div>

                                    <div
                                        style="
                                            font-size:11px;
                                            color:#718096;
                                            text-transform:uppercase;
                                        "
                                    >
                                        Time
                                    </div>

                                    <strong
                                        style="
                                            display:block;
                                            margin-top:5px;
                                            color:#102a43;
                                        "
                                    >

                                        ${eventTime}

                                    </strong>

                                </div>

                                <div>

                                    <div
                                        style="
                                            font-size:11px;
                                            color:#718096;
                                            text-transform:uppercase;
                                        "
                                    >
                                        Venue
                                    </div>

                                    <strong
                                        style="
                                            display:block;
                                            margin-top:5px;
                                            color:#102a43;
                                        "
                                    >

                                        ${eventVenue}

                                    </strong>

                                </div>

                                <div>

                                    <div
                                        style="
                                            font-size:11px;
                                            color:#718096;
                                            text-transform:uppercase;
                                        "
                                    >
                                        Price
                                    </div>

                                    <strong
                                        style="
                                            display:block;
                                            margin-top:5px;
                                            color:#102a43;
                                        "
                                    >

                                        ${eventPrice}

                                    </strong>

                                </div>

                            </div>

                            <div
                                style="
                                    margin-top:18px;
                                    padding-top:18px;
                                    border-top:1px solid #edf2f7;
                                "
                            >

                                <div
                                    style="
                                        font-size:11px;
                                        color:#718096;
                                        text-transform:uppercase;
                                    "
                                >
                                    Student
                                </div>

                                <strong
                                    style="
                                        display:block;
                                        margin-top:5px;
                                        color:#102a43;
                                    "
                                >

                                    ${studentName}

                                </strong>

                            </div>

                            ${
                                isPaid
                                    ? `

                                        <div
                                            style="
                                                margin-top:18px;
                                                padding:12px 14px;
                                                background:#f5f9fc;
                                                border-radius:10px;
                                            "
                                        >

                                            <div
                                                style="
                                                    font-size:11px;
                                                    color:#718096;
                                                    text-transform:uppercase;
                                                "
                                            >
                                                Payment Reference
                                            </div>

                                            <strong
                                                style="
                                                    display:block;
                                                    margin-top:5px;
                                                    color:#102a43;
                                                    font-size:14px;
                                                "
                                            >

                                                ${escapeHTML(
                                                    data.transaction_reference ||
                                                    "SUPA PAYMENT"
                                                )}

                                            </strong>

                                        </div>

                                      `
                                    : ""
                            }

                            <div
                                style="
                                    border-top:1px dashed #cbd5e0;
                                    margin-top:22px;
                                    padding-top:18px;
                                    text-align:center;
                                "
                            >

                                <div
                                    style="
                                        font-size:11px;
                                        color:#718096;
                                        text-transform:uppercase;
                                        letter-spacing:1px;
                                    "
                                >
                                    Ticket Number
                                </div>

                                <div
                                    style="
                                        font-size:22px;
                                        font-weight:800;
                                        color:#25aae1;
                                        letter-spacing:1px;
                                        margin-top:6px;
                                    "
                                >

                                    ${ticketNumber}

                                </div>

                                <div
                                    style="
                                        display:inline-block;
                                        margin-top:10px;
                                        padding:5px 12px;
                                        border-radius:20px;
                                        background:${statusBackground};
                                        color:${statusColor};
                                        font-size:11px;
                                        font-weight:700;
                                    "
                                >

                                    <i
                                        class="fa-solid ${statusIcon}"
                                    ></i>

                                    ${statusLabel}

                                </div>

                            </div>

                        </div>

                    </div>

                    <div
                        class="ticket-actions"
                        style="margin-top:20px;"
                    >

                        <button
                            class="btn btn-primary"
                            id="downloadTicketBtn"
                            type="button"
                        >

                            <i
                                class="fa-solid fa-download"
                            ></i>

                            Download Ticket

                        </button>

                        <button
                            class="btn btn-outline"
                            id="printTicketBtn"
                            type="button"
                        >

                            <i
                                class="fa-solid fa-print"
                            ></i>

                            Print / Save PDF

                        </button>

                        <button
                            class="btn btn-outline modal-ok"
                            type="button"
                        >

                            Done

                        </button>

                    </div>

                </div>

            </div>

        `;

        /* =========================================
           DOWNLOAD TICKET
        ========================================= */

        const downloadButton =
            modalRoot.querySelector(
                "#downloadTicketBtn"
            );

        if (downloadButton) {

            downloadButton.addEventListener(
                "click",
                function () {

                    const ticket =
                        document.getElementById(
                            "digitalTicket"
                        );

                    if (!ticket) {
                        return;
                    }

                    const ticketHtml = `

                        <!DOCTYPE html>

                        <html>

                        <head>

                            <meta charset="UTF-8">

                            <meta
                                name="viewport"
                                content="width=device-width, initial-scale=1.0"
                            >

                            <title>
                                SupaPass DU Ticket - ${ticketNumber}
                            </title>

                            <style>

                                body {
                                    font-family: Arial, sans-serif;
                                    background: #eef5f9;
                                    margin: 0;
                                    padding: 40px 20px;
                                    color: #102a43;
                                }

                                .ticket {
                                    max-width: 650px;
                                    margin: auto;
                                    background: white;
                                    border-radius: 18px;
                                    overflow: hidden;
                                    box-shadow: 0 10px 30px rgba(16,42,67,0.15);
                                }

                                .ticket-header {
                                    background: #102a43;
                                    color: white;
                                    padding: 25px;
                                }

                                .brand {
                                    font-size: 28px;
                                    font-weight: bold;
                                }

                                .tagline {
                                    font-size: 13px;
                                    opacity: 0.85;
                                    margin-top: 5px;
                                }

                                .content {
                                    padding: 30px;
                                }

                                .label {
                                    font-size: 11px;
                                    color: #718096;
                                    text-transform: uppercase;
                                    letter-spacing: 1px;
                                }

                                .event-title {
                                    font-size: 25px;
                                    margin: 7px 0 25px;
                                }

                                .details {
                                    display: grid;
                                    grid-template-columns: 1fr 1fr;
                                    gap: 25px;
                                }

                                .detail strong {
                                    display: block;
                                    margin-top: 6px;
                                }

                                .payment {
                                    margin-top: 20px;
                                    padding: 12px;
                                    background: #f5f9fc;
                                    border-radius: 10px;
                                }

                                .ticket-number {
                                    border-top: 1px dashed #cbd5e0;
                                    margin-top: 30px;
                                    padding-top: 25px;
                                    text-align: center;
                                }

                                .number {
                                    font-size: 25px;
                                    font-weight: bold;
                                    color: #25aae1;
                                    margin-top: 8px;
                                }

                                .status {
                                    display: inline-block;
                                    margin-top: 12px;
                                    padding: 7px 15px;
                                    border-radius: 20px;
                                    background: ${
                                        isPaid
                                            ? "#e8f7fd"
                                            : "#eef7ed"
                                    };
                                    color: ${
                                        isPaid
                                            ? "#1679a6"
                                            : "#3f7d45"
                                    };
                                    font-size: 12px;
                                    font-weight: bold;
                                }

                                .footer {
                                    padding: 18px 30px;
                                    background: #f7fafc;
                                    font-size: 12px;
                                    color: #718096;
                                    text-align: center;
                                }

                                @media print {

                                    body {
                                        background: white;
                                        padding: 0;
                                    }

                                    .ticket {
                                        box-shadow: none;
                                    }

                                }

                            </style>

                        </head>

                        <body>

                            <div class="ticket">

                                <div class="ticket-header">

                                    <div class="brand">
                                        SUPAPASS DU
                                    </div>

                                    <div class="tagline">
                                        Your campus. Your events. Your pass.
                                    </div>

                                </div>

                                <div class="content">

                                    <div class="label">
                                        Event
                                    </div>

                                    <div class="event-title">
                                        ${eventTitle}
                                    </div>

                                    <div class="details">

                                        <div class="detail">

                                            <div class="label">
                                                Date
                                            </div>

                                            <strong>
                                                ${eventDate}
                                            </strong>

                                        </div>

                                        <div class="detail">

                                            <div class="label">
                                                Time
                                            </div>

                                            <strong>
                                                ${eventTime}
                                            </strong>

                                        </div>

                                        <div class="detail">

                                            <div class="label">
                                                Venue
                                            </div>

                                            <strong>
                                                ${eventVenue}
                                            </strong>

                                        </div>

                                        <div class="detail">

                                            <div class="label">
                                                Price
                                            </div>

                                            <strong>
                                                ${eventPrice}
                                            </strong>

                                        </div>

                                        <div class="detail">

                                            <div class="label">
                                                Student
                                            </div>

                                            <strong>
                                                ${studentName}
                                            </strong>

                                        </div>

                                    </div>

                                    ${
                                        isPaid
                                            ? `

                                                <div class="payment">

                                                    <div class="label">
                                                        Payment Reference
                                                    </div>

                                                    <strong>
                                                        ${escapeHTML(
                                                            data.transaction_reference ||
                                                            "SUPA PAYMENT"
                                                        )}
                                                    </strong>

                                                </div>

                                              `
                                            : ""
                                    }

                                    <div class="ticket-number">

                                        <div class="label">
                                            Ticket Number
                                        </div>

                                        <div class="number">
                                            ${ticketNumber}
                                        </div>

                                        <div class="status">

                                            ${
                                                isPaid
                                                    ? "✓ PAID"
                                                    : "✓ FREE TICKET"
                                            }

                                        </div>

                                    </div>

                                </div>

                                <div class="footer">

                                    Present this ticket at event entry.<br>

                                    SupaPass DU — Your campus. Your events. Your pass.

                                </div>

                            </div>

                        </body>

                        </html>

                    `;

                    const blob =
                        new Blob(
                            [ticketHtml],
                            {
                                type:
                                    "text/html"
                            }
                        );

                    const downloadUrl =
                        URL.createObjectURL(
                            blob
                        );

                    const link =
                        document.createElement(
                            "a"
                        );

                    link.href =
                        downloadUrl;

                    link.download =
                        `SupaPass-Ticket-${ticketNumber}.html`;

                    document.body.appendChild(
                        link
                    );

                    link.click();

                    document.body.removeChild(
                        link
                    );

                    URL.revokeObjectURL(
                        downloadUrl
                    );

                }
            );
        }

        /* =========================================
           PRINT TICKET
        ========================================= */

        const printButton =
            modalRoot.querySelector(
                "#printTicketBtn"
            );

        if (printButton) {

            printButton.addEventListener(
                "click",
                function () {

                    const ticket =
                        document.getElementById(
                            "digitalTicket"
                        );

                    if (!ticket) {
                        return;
                    }

                    const printWindow =
                        window.open(
                            "",
                            "_blank"
                        );

                    if (!printWindow) {

                        alert(
                            "Please allow pop-ups to print your ticket."
                        );

                        return;
                    }

                    printWindow.document.write(`

                        <!DOCTYPE html>

                        <html>

                        <head>

                            <title>
                                SupaPass DU Ticket
                            </title>

                            <style>

                                body {
                                    font-family: Arial, sans-serif;
                                    padding: 30px;
                                    background: white;
                                }

                                #digitalTicket {
                                    max-width: 650px;
                                    margin: auto;
                                }

                                @media print {

                                    body {
                                        padding: 0;
                                    }

                                }

                            </style>

                        </head>

                        <body>

                            ${ticket.outerHTML}

                        </body>

                        </html>

                    `);

                    printWindow.document.close();

                    printWindow.focus();

                    printWindow.onload =
                        function () {

                            printWindow.print();

                        };

                }
            );
        }

        /* =========================================
           DONE BUTTON
        ========================================= */

        const okButton =
            modalRoot.querySelector(
                ".modal-ok"
            );

        if (okButton) {

            okButton.addEventListener(
                "click",
                function (event) {

                    event.preventDefault();

                    modalRoot.innerHTML =
                        "";

                }
            );
        }
    }

    /* =========================================
       CLOSE MODAL OUTSIDE
    ========================================= */

    document.addEventListener(
        "click",
        function (event) {

            if (
                event.target.classList.contains(
                    "modal-overlay"
                )
            ) {

                const modalRoot =
                    document.getElementById(
                        "modalRoot"
                    );

                if (modalRoot) {

                    modalRoot.innerHTML =
                        "";

                }

            }

        }
    );

    /* =========================================
       USER ACCOUNT AND LOGOUT
    ========================================= */

    const userAccount =
        document.getElementById(
            "userAccount"
        );

    const logoutBtn =
        document.getElementById(
            "logoutBtn"
        );

    let loggedInUser =
        null;

    try {

        loggedInUser =
            JSON.parse(
                localStorage.getItem(
                    "supaPassUser"
                )
            );

    } catch (error) {

        console.error(
            "Could not read user account:",
            error
        );

    }

    if (
        loggedInUser &&
        userAccount
    ) {

        userAccount.textContent =
            `Hi, ${
                loggedInUser.name ||
                "Student"
            }`;

    }

    if (
        loggedInUser &&
        logoutBtn
    ) {

        logoutBtn.style.display =
            "inline-flex";

    }

    if (logoutBtn) {

        logoutBtn.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                localStorage.removeItem(
                    "supaPassUser"
                );

                alert(
                    "You have successfully logged out."
                );

                window.location.href =
                    `${BASE}/auth/auth.html`;

            }
        );
    }

    /* =========================================
       START APPLICATION
    ========================================= */

    loadEventsFromDatabase();

});