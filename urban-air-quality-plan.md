# Urban Air Quality Assistant — Unslop Plan

## Direction (Confirmed)

**Product.** A GenAI assistant that gives families and communities personalized, location-aware guidance for navigating severe winter smog and urban air pollution — low-emission routines, indoor air hacks, and sustainable alternatives with clear impact explanations.

**Character.** Calm, exact, a little warm — health and family safety need clarity and care, not hype.

**World.** The winter city: cold mornings, visible smog, apartment windows, heating choices, school runs, indoor air. The palette pulls from this world — cold greys, warm ambers, the blue of clear sky.

**Moments.**
- Primary: Real-time AQI chart (24h trend) showing outdoor vs indoor air quality with threshold reference lines
- Secondary: Recommendation cards with rendered objects (air purifier, person with mask, range hood) as subtle background illustrations

**Signature.** Live AQI status dot in top bar that breathes with current reading — color-coded to AQI category (green/amber/orange/red/purple), used nowhere else.

---

## Nine Passes Plan

### 1. Spacing
- 4px baseline grid throughout
- Sidebar: 260px fixed, nav rows 36px tall, 4px gap, section labels 24px above / 8px below
- Main content: 32px page padding, capped at 1520px
- Cards: 24px internal padding, 16px gap between cards in grids
- Stats row: 4 equal cards, 16px gap
- Hero spacing: 96px from nav to headline (not applicable — this is an app dashboard)

### 2. Color
- **Neutral ramp:** Graphite tinted warm (winter city)
  - Deepest: `#0f0f10` (sidebar)
  - Page bg: `#141415`
  - Card: `#19191b`
  - Raised: `#232325`
  - Hairline: primary text at 8% opacity
  - Text: primary `#ededed`, secondary `#a1a1a6`, muted `#85858b`
- **Accent:** Amber `#e8a03d` (streetlight/heater glow) — used only for primary button, selection, signature AQI dot
- **Semantic AQI colors** (toned to palette):
  - Good: `#4cc38a`
  - Moderate: `#e8a03d` (same as accent)
  - Unhealthy: `#f08040`
  - Very Unhealthy: `#e5484d`
  - Hazardous: `#9b3cdd`
- No hue gradients, no gradient text, no glows, no colored shadows

### 3. Icons
- Lucide set, 18px, 1.5 stroke width
- Color = text role (secondary/muted), never custom colors
- Fixed 18px icon box in nav rows, 10px gap to label
- No emoji anywhere

### 4. Copy
- Headlines: "Dashboard", "Today's Recommendations", "7-Day Forecast" — specific, no hype
- No exclamation marks, no greeting headlines
- Changes with reference: "+18 vs 1 hr ago", "~65% reduces exposure"
- Short labels: "Refresh", "View full calendar"
- No trailing periods on labels/buttons
- Plausible mock data: AQI 142, PM₂.₅ 58 µg/m³, specific times, real neighborhood

### 5. Type
- **Interface:** Geist (400/500/600) — precise, technical, calm
- **Display:** Newsreader (serif) for page titles, card headlines — editorial, human
- **Mono:** Geist Mono for figures, AQI values, tabular data
- Scale: Hero 32px (page title), Card figures 28px, Body 14px, Meta 12px
- No uppercase tracked labels, no italic, no negative tracking under 16px
- Tabular nums on all figures

### 6. Layout
- App shell: sidebar (260px) + fluid content (max 1520px)
- Stats row: 4 compact cards above main chart
- Primary chart: full width, 280px tall
- Recommendations: auto-fit grid (min 320px), 3 cards with rendered objects
- Forecast: 7 cards, auto-fit (min 200px)
- Mobile: sidebar collapses to drawer, stats stack, forecast 2-col then 1-col

### 7. Details
- Radius: controls 8px, cards 14px, panels 18px (nested: inner = outer - padding)
- AQI status dot: pill radius (9999px), breathes with CSS animation
- Chart: muted grid, mono labels, one accent color per series (outdoor=white, indoor=green), threshold dashed amber
- Stat cards: label + big figure + change with comparison, no sparklines
- Recommendation cards: accent top border (3px), impact badge with mono value
- Hover: surface step + hairline, no scale transforms
- Focus: 2px accent outline, 2px offset

### 8. Visuals
- **Primary moment:** Canvas-based AQI chart — real data visualization, not decoration
- **Secondary moments:** Inline SVG "rendered objects" in recommendation cards (person with mask, air purifier, range hood) — subtle, 15% opacity, positioned bottom-right
- No stock photos, no glossy blobs, no AI robots
- Objects drawn in currentColor to inherit card accent color

### 9. Motion
- One easing: `cubic-bezier(0.22, 1, 0.36, 1)`
- Durations: fast 120ms (hover/press), normal 180ms, slow 300ms (drawer)
- AQI dot: 3s breathe animation (scale + opacity)
- Refresh button: 500ms rotate on click
- Sidebar drawer: 300ms slide + fade overlay
- No animate-pulse, no hover:scale on cards, no transition-all
- Respects `prefers-reduced-motion`

---

## Checklist (from unslop)
- [ ] Direction written and every pass follows it
- [ ] Every spacing value on 4px scale, equal things equal sizes
- [ ] Icons, labels, numbers each in one aligned column
- [ ] One tinted neutral ramp, three text roles, one accent with 4.5:1 contrast
- [ ] No hue gradients, gradient text, glows, colored shadows, color blobs
- [ ] No emoji in interface
- [ ] One icon set at one size and stroke
- [ ] Type chosen for character, weights 400-600, no uppercase tracked labels
- [ ] No exclamation marks, no trailing periods on short strings, no greeting headline
- [ ] Numbers in one format with tabular figures
- [ ] Nested radii add up
- [ ] Table row states distinct (header, value, selection, focus)
- [ ] Buttons share control radius
- [ ] Primary moment (AQI chart) is real visualization, not filler
- [ ] First screen composed as whole, no dead empty band
- [ ] No looping/bouncy motion, one easing curve, no animated layout properties
- [ ] Template check: if product name swapped, would screen still fit? (No — AQI chart, rendered objects, signature dot are specific to air quality)

---
