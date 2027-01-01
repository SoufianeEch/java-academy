# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: university students of the Faculté des Sciences de Tétouan (filière SMI, semester 5) who follow and revise the official courses, TDs and past exams of their modules, often on a phone, with the heaviest use before exams (owner-confirmed, 2027-01-01).

Secondary: other French-speaking university students in computer science and mathematics. The platform is built for Tétouan first and is meant to welcome others as courses are added (owner-confirmed).

## Product Purpose

Learn Academy turns official university course material (slides, TD statements and corrections, past exams) into interactive, structured courses: each topic states its objectives, explains the essentials, shows worked examples and interactive figures, flags common exam traps and ends with a self-check. Success is a student who can find the right topic in seconds, understand it, practise it and know what changed since they last studied it.

## Positioning

Content is grounded in the module's own official documents (kept in `resources/`, cited on every topic with the official pages one click away) and every result is re-derived; errors in the official material are pointed out where students meet them. Courses embed working tools for the subject (Java studio, SQL lab, UML workbench, interactive linear-programming plots, Simplex tableaux) instead of static text.

## Operating Context

Self-paced study and exam revision, on phones and laptops. Students move between a course, its TDs and its exam. Progress is kept in the browser (no account required); the platform also has accounts (OTP e-mail sign-in) and an AI tutor. An admin console (`admin-app/`) controls feature flags, the course catalogue (active / soon / hidden), the platform appearance (palette) and announcements.

## Capabilities and Constraints

- Courses today: Java avancé, Bases de données avancées, COO en UML, Recherche opérationnelle (migrated to the Astro site, `site/`); Rust is announced as "soon" in `projects.json`.
- The course list comes from `projects.json`, overridable per course from the admin catalogue.
- Language: French. Students are addressed with « vous ».
- Light and dark: the site follows the device setting by default, with a remembered toggle; an admin-enforced palette wins (owner-confirmed).
- Design tokens are shared with the older pages and the admin (`css/tokens.css`, 27 palettes). UI components are shadcn (base-nova), Remix Icon for icons.
- The new course home (the course wheel) replaces the public home page now (owner decision, 2027-01-01); courses not yet migrated keep their existing pages.
- Usage telemetry (page view, heartbeat) feeds the admin's live view and must keep working on every public page.

## Brand Commitments

- Name: Learn Academy. Monogram: the hand-drawn "L" in a circle (SVG in `index.html`, animated on the old home).
- Typefaces: NewBlack (display) and Google Sans Flex (text), IBM Plex Mono for code.
- Voice: plain, precise French; no hype.

## Evidence on Hand

Real course content and the official documents in `resources/`. There are no testimonials, user counts or metrics to quote; do not invent any. Student reviews exist (`reviews.html`, reviews API) and can be linked, not quoted without permission.

## Product Principles

- Grounded over impressive: never state a fact the official material or a re-derivation does not support.
- The student should always know where they are, what comes next and what changed.
- Tools and figures serve understanding; chrome stays quiet.
