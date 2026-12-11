# Taventra — Event Registration & Operations Platform

Taventra is a web-based event discovery, registration, scheduling, and organizer management platform built for **Arrowstack Web Development Internship — Project 2: Event Registration & Operations Website**.

## 1. Overview & Business Use Case
Event organizers often juggle spreadsheets, scattered chat links, and manual attendee tracking when hosting workshops, mixers, community meetups, or ticketed sessions. **Taventra** provides:
- **Public Event Discovery & Details (`index.html`, `events.html`, `event-details.html`)**: Browse events, view cover imagery, promotional video/audio previews, session schedules, pricing, and share unique event links.
- **Attendee Registration & Return Redirect (`register.html`, `signup.html`, `login.html`, `attendee-dashboard.html`)**: Seamless sign-up/login redirect back to the target event (`?next=...`), instant ticket confirmation (`TV-...` reference), duplicate-registration protection, and attendee ticket history.
- **Organizer Workspace & Operations (`organizer-dashboard.html`, `create-event.html`)**: Create, edit (`?edit=<id>`), publish, or delete events; upload cover images and media; build chronological event schedules; copy shareable event links; and inspect/export attendee contact records (name, email, phone, ticket type, reference, and amount).

## 2. Documented Stack & Architecture Choice
Project 2 lists React/Next.js, Node.js/Express, and PostgreSQL as a suggested stack and permits documented alternatives suited to scope and timeline. Taventra uses:
- **Frontend**: Semantic HTML5, modular CSS3 (`css/`), and Vanilla JavaScript (`js/`)
- **Backend-as-a-Service & Database**: **Supabase** (PostgreSQL database, Row-Level Security policies, Auth, and Storage buckets for event images and media)
- **Cloud Hosting**: **Netlify** (static site hosting and live deployment)

## 3. Project Structure
```text
taventra/
├── index.html
├── events.html
├── event-details.html
├── register.html
├── login.html
├── signup.html
├── attendee-dashboard.html
├── organizer-dashboard.html
├── create-event.html
├── css/
├── js/
├── README.md
├── PROJECT_DOCUMENTATION.md
├── QA_VALIDATION_LOG.md
└── WORK_LOG.md
```

## 4. Setup & Reproduction Guide for Reviewers
1. **Host or Serve Locally**: Open the project folder with a local static server (such as VS Code Live Server) or view the live deployed URL on Netlify.
2. **Supabase Configuration**:
   - Ensure `public.profiles`, `public.events`, `public.event_schedules`, and `public.registrations` tables exist with Row-Level Security (RLS) policies enabling authenticated organizers to manage their own events/schedules and view registrations/profiles for attendees of their events.
   - Ensure Supabase Storage buckets (`event-images`, `event-media`) and Auth settings match the project setup.
3. **Test Flows**:
   - **Organizer Flow**: Sign up/log in as an `organizer` -> open `organizer-dashboard.html` -> create or edit an event (`create-event.html`) -> publish -> copy event link -> view attendee records and export CSV.
   - **Attendee Flow**: Open a shared event link (`event-details.html?event=<id>`) -> click register -> if logged out, sign up/log in with return redirect -> complete registration and check `attendee-dashboard.html`.

## 5. Known Limitations & Future Improvements
- **Payment Gateway**: Paid ticket amounts (`amount_paid`) are recorded on confirmation without a live payment processor (such as Paystack) integrated yet; integrating Paystack/webhooks is planned as a next step.
- **Role Selection & Production Hardening**: Server-side role verification/edge functions and automated end-to-end tests are recommended before scaling to high traffic.