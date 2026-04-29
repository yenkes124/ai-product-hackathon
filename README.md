# Meeting Funnel — High-Fidelity Prototype

**Live demo:** [LIVE_URL_PLACEHOLDER](https://LIVE_URL_PLACEHOLDER)

## What this is

Meeting Funnel is a Google Workspace Calendar add-on that runs a meeting through a four-stage funnel before the invite goes out: pick a meeting type, write a brief, check the organizer's Drive for documents that already answer the questions (with author inference for suggested attendees), and build a tight invite list capped at four — with required justification to add a fifth person. The goal is to put all the rigor on the organizer so downstream attendees get a clean meeting or no meeting at all.

## What's in this repo

A static HTML mockup of the v2 sidebar across all five stages (Input + meeting type, Loading, Results + author chips, Attendees & justification, Sent confirmation), rendered against a generic host calendar for context. React + Babel run in the browser via CDN — no backend, no build step, no npm.

## Run locally

Open `index.html` through a local server (opening it directly via `file://` won't work because the browser blocks Babel from loading the `.jsx` files cross-origin):

```
npx serve .
```

Then open the URL it prints (usually `http://localhost:3000`).

A floating "Tweaks" panel in the corner lets you jump between stages and switch the meeting type without going through the flow.

## Deploy

Connect this repo to Vercel for automatic deploys, or enable GitHub Pages in Settings → Pages. Both serve it as-is.

## Tech

HTML + CSS + React 18 (UMD CDN) + Babel Standalone + Google Fonts (Inter Tight, JetBrains Mono). All glyphs are inline SVGs — no icon library, no images, no build, no npm.
