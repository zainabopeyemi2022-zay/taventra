# Taventra — Requirements, Architecture Decisions & Limitations

## 1. Problem Statement & Business Use Case
- **Problem**: Organizers need a single place to publish event details, structured schedules, and media, share unique event links, and track attendee registrations without manual form chaos; attendees need a clear flow to discover events, register quickly, and view their tickets.
- **Primary Stakeholders**:
  1. **Event Organizers**: Create, edit, and publish events, share links, monitor event/registration counts, and access attendee records.
  2. **Attendees**: Browse events, sign up/log in smoothly from an event registration flow, reserve tickets, and view registered events.
- **Success Conditions**:
  - Organizers can create, edit, publish, delete, and share events with persistent database storage.
  - Attendees can register cleanly with validation, receive a unique ticket reference (`TV-...`), and are blocked from duplicate registrations on the same event.
  - Responsive layout, clear error states, and live deployment are verified.

## 2. Core Functional & Technical Requirements
- Responsive layouts across desktop, tablet, and mobile viewports.
- Accessible navigation, clear form labels, client-side input validation, and visible status/error feedback.
- PostgreSQL persistence via Supabase with Row-Level Security (RLS) for user ownership and role isolation.
- Event scheduling (sessions, speakers, start/end times, descriptions) and media support (cover image, video, audio).
- Shareable per-event URLs (`event-details.html?event=<id>`) and post-auth return redirection (`?next=...`).

## 3. Key Technical Decisions & Trade-Offs
1. **Vanilla HTML/CSS/JS + Supabase + Netlify instead of a custom Node/React build**:
   - *Decision*: Used multi-page HTML/CSS/JS paired directly with Supabase client SDK and hosted on Netlify.
   - *Trade-off*: Fast iteration, zero build-step overhead, and direct PostgreSQL/Auth/Storage integration, at the cost of manual DOM rendering and client-side state coordination.
2. **Deferred Live Payment Gateway Integration**:
   - *Decision*: Recorded `ticket_price` into `amount_paid` and confirmed registrations directly in Supabase rather than wiring a live payment gateway without production credentials.
   - *Trade-off*: Allows complete end-to-end testing of free and paid ticket records immediately, while requiring a real gateway integration (e.g., Paystack) before accepting real money.
3. **Edit-in-Place via Query Parameter (`?edit=<id>`)**:
   - *Decision*: Reused `create-event.html` and `js/create-event.js` when `?edit=<id>` is present, pre-filling existing event fields and schedule rows.
   - *Trade-off*: Prevents duplicating form markup and lets organizers update images, details, and schedules without re-entering everything from scratch.

## 4. Security, Privacy & Data Integrity Practices
- Only non-sensitive public client keys are used on the frontend; database access relies on Supabase Auth sessions and RLS policies.
- Attendee contact details (`full_name`, `email`, `phone`) are scoped so organizers only access records tied to events they own (`organizer_id = auth.uid()`).
- Unique registration constraints prevent duplicate bookings by the same attendee for the same event.