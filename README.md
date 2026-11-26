# Vayu — Urban Air Quality Assistant

A calm, location- and household-aware GenAI assistant built for **PromptWars: Virtual** (Google for Developers & Hack2skill) to help families navigate severe winter smog with low-emission routines, indoor air quality controls, and sustainable alternatives backed by clear impact estimates.

## Why Vayu

Winter smog events combine shallow atmospheric inversions with morning traffic, residential heating, and indoor cooking spikes. Rather than showing generic AQI numbers, Vayu translates outdoor station telemetry into household-specific actions:

- **Live & Baseline Air Quality Telemetry**: Preloaded winter-smog city presets plus live global city search and refresh powered by the **Open-Meteo Air Quality, Weather, and Geocoding APIs** (with automatic offline baseline fallback).
- **24-Hour Outdoor vs Indoor Canvas Chart**: Custom HTML5 Canvas visualization plotting outdoor ambient AQI against estimated indoor AQI and the `100` moderate threshold with interactive hover inspection.
- **Personalized Guidance Assistant**: Context-aware advisor reading your active station, inversion risk, apartment sealing, stove type, HEPA mode, and family sensitivities. Works out-of-the-box via a built-in indoor physics and domain engine, or live with **Gemini 2.5 Flash** (`VITE_GEMINI_API_KEY` or browser-local key in **Household & Location**).
- **Indoor Air Simulator & Low-Emission Schedule**: Single-zone infiltration and filtration simulator alongside time-slotted routines for school runs, midday cross-ventilation windows, evening kitchen venting, and overnight bedroom sealing.
- **7-Day Inversion Forecast Calendar**: Interactive 7-day breakdown showing peak/low AQI, wind dispersal, inversion risk, cleanest outdoor windows, and sustainable community actions.

## Prompt-Driven Architecture

The interface and implementation follow the nine-pass design specification in [`urban-air-quality-plan.md`](./urban-air-quality-plan.md):

- **Palette**: Warm-tinted graphite neutral ramp (`#0f0f10` sidebar, `#141415` page, `#19191b` card, `#232325` raised), `#e8a03d` amber accent, and semantic AQI status colors.
- **Typography**: `Newsreader` for editorial titles, `Geist Sans` for UI copy, and `Geist Mono` with `tabular-nums` for all air quality figures.
- **Craft Details**: Breathing live AQI status indicator in the top bar, Lucide `18px` (`1.5` stroke) icons, and `currentColor` inline SVG object illustrations inside recommendation cards.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6
- **Visualization & Icons**: HTML5 Canvas 2D, Inline SVG, Lucide React
- **Fonts**: Self-hosted `@fontsource/geist-sans`, `@fontsource/geist-mono`, `@fontsource/newsreader`
- **Data & AI**: Open-Meteo Air Quality / Weather / Geocoding APIs, Google Gemini API (`gemini-2.5-flash`, optional)

## Local Setup

```bash
npm install
npm run dev
```

To enable live Gemini responses via environment variables (optional):

```bash
cp .env.example .env
# Add your Gemini API key to VITE_GEMINI_API_KEY
```

### Production Build

```bash
npm run build
npm run preview
```
