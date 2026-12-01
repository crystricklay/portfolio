# Apiary Portfolio — Specification

Status: draft v1 (2026-11-29). Content uses placeholders until real data is provided.

## 1. Concept

A personal portfolio presented as an **apiary**. Every place the owner worked or studied, and every notable project, is a **hive**. Visitors explore a single 3D scene freely, open hives to read details, and see skills as a **meadow** of flowers that feeds the hives.

- Language: English only.
- Tone: minimal and calm, but detailed and physically believable up close.
- Keep the wider scene cool, with warm highlights reserved for base lighting, flower centers, and metallic combs.

## 2. Tech stack and hosting

| Concern | Choice |
|---|---|
| Framework | Next.js (App Router), `output: 'export'` (fully static) |
| 3D | three.js + React Three Fiber + drei (+ `@react-three/postprocessing` where needed) |
| Animation | GSAP for camera moves, hive and frame transitions, UI panels. R3F `useFrame` for continuous idle motion (bees, subtle sway) |
| Language | TypeScript, strict |
| Hosting | GitHub Pages, deployed by a GitHub Actions workflow (`actions/deploy-pages`) |

Static-export constraints that must hold:
- No server features: no route handlers, no ISR, no middleware, no `next/image` optimization (`images.unoptimized: true`).
- `trailingSlash: true` and a `.nojekyll` file in the output.
- Repository: `portfolio` (project site), served at `https://<user>.github.io/portfolio/`. `basePath` and `assetPrefix` are `/portfolio`, defined in one config constant. All asset URLs (HDRI, textures, CV PDF) must respect it.
- All 3D assets are self-hosted under `public/`. No runtime CDN fetches (for example, no drei `Environment preset`, which loads from a CDN).

## 3. Information architecture

| Route | Purpose |
|---|---|
| `/` | Intro overlay (About), then the 3D apiary with HTML overlays |
| `/hives/[slug]/` | Pre-rendered page per hive (`generateStaticParams`). Shows the same scene focused on that hive with its panel open. Without WebGL it renders the 2D detail. Gives every hive a shareable URL and makes it indexable. |
| `/list/` | Accessible 2D view: the full timeline, skills and contact as plain semantic HTML |
| `/cv.pdf` | Static résumé file in `public/` |

Global UI chrome (HTML, above the canvas): owner name/mark, a **3D ↔ List** toggle, a **Contact** button, and a **CV** link.

## 4. The scene

### 4.1 Layout
- Hives stand on a soft, neutral ground plane, arranged on an **invisible hex grid**.
- Placement is computed from data by a pure, unit-tested layout function. Default: chronological spiral, oldest near the center, most recent on the outer ring. An optional per-hive `position` override exists in content.
- The **meadow** of skill flowers surrounds the hive cluster in a loose ring.
- The **beekeeper's spot** (the About/entry point) sits at the edge facing the cluster. The intro camera starts there.

### 4.2 Navigation: free 3D map only
- Camera: drei `CameraControls` (or OrbitControls) with constraints: polar angle limited so the camera never goes below the ground or straight overhead, zoom limits, and pan clamped to the apiary bounds. Damping on.
- **Hover** a hive: it lifts slightly, its glass brightens, and a floating label shows name, type and years.
- **Click** a hive: a GSAP camera fly-to frames the hive, its frames slide out, and the detail panel opens. The URL updates to `/hives/[slug]/` via the History API (no reload).
- **Close** (Esc, close button, or clicking empty space): the frames retract and the camera returns to the previous overview pose.
- **Keyboard**: Tab and Shift+Tab cycle through hives in chronological order (focus is mirrored in 3D with a ring highlight), Enter opens, Esc closes, arrow keys orbit.
- **Touch**: one-finger orbit, pinch zoom, tap to open.
- A small "reset view" button restores the overview.

### 4.3 Hive: abstract hexagonal tower
Each hive is a stack of **hexagonal prism "supers"** (tiers) with a cap and a base.

Encoding:
- **Height = duration.** Total height scales with months spent, clamped to a min and max so short stints stay visible and long ones don't dominate.
- **Each tier = one role or major sub-project** inside that entry (for example, Intern → Engineer → Senior). Tier order is bottom to top, chronological.
- **Frames:** each tier holds thin comb frames. On open, the frames of the selected tier slide out like drawers. Each frame is one highlight or achievement shown in the panel.
- **Type is shown by material and marker, not by color:**
  - *Company*: clear frosted glass, brushed-metal cap.
  - *University*: more heavily etched glass with a denser engraved cell pattern, stone base.
  - *Project*: a slimmer single-column tower, thinner glass, open-lattice cap.
- A **monogram** (1–3 letters, derived from the name unless overridden) is engraved on the front face as a normal-mapped etch, not printed in color. No company logos are used.
- **Current entry** (no end date): a soft internal glow plus more bee traffic.

Geometry is **procedural** (hex prisms, comb cells and frames built in code with instancing). No large GLTF models are required. Comb cells use instanced meshes, plus a normal map for fine detail.

### 4.4 Visual style: frosted glass
- Hives and flowers are made of **translucent frosted glass**: transmission, roughness, thickness, subtle chromatic aberration, and a visible internal honeycomb structure seen through the glass.
- Background: a neutral cool-gray studio gradient with soft, low-contrast fog toward the horizon.
- Lighting: a small self-hosted HDRI for reflections and refraction, one soft key light, contact shadows under hives.
- **UI accent: ice blue**, starting at `#A8DCF0` and adjusted during implementation for AA contrast on the overlays. It is shared by CSS and three.js for focus, hover, active states, and the current workplace.
- Post-processing (high tier only): light bloom restricted to the accent, subtle vignette, optional SMAA.
- Typography: one neutral grotesk for UI (self-hosted via `next/font`). Overlays are frosted-glass HTML panels (`backdrop-filter`) that echo the 3D material.

### 4.5 Ambient life
- **Bees**: small instanced particles flying soft curved paths between flowers and hives. More traffic around current or longer entries. When a skill or hive is selected, bees trace the links between them (see 4.6).
- Very subtle idle motion: grass and flower sway, light caustics under the glass.
- All ambient motion stops under `prefers-reduced-motion`.

### 4.6 Meadow: skills
- Each skill is a **glass flower**. Flower size reflects how many hives use the skill. The flower variant reflects the skill category (language, framework, tool, domain).
- **Hover or click a flower**: the hives that used it highlight, bee trails connect them, and other hives dim. A small tooltip lists the skill and its hives.
- Opening a hive highlights its flowers in return.
- Skills also appear as tags in the hive panel and in the 2D list.

## 5. HTML overlays

- **Intro / About**: on first load, a frosted overlay with name, role, a one-paragraph bio and an "Enter the apiary" button. On enter, GSAP dollies the camera from the beekeeper's spot to the overview. It is skippable and remembered per session. It can be reopened from the header.
- **Hive panel**: a side sheet on desktop, a bottom sheet on mobile. Contents: type badge, name, location, period, a tier list (roles), the selected tier's frames (highlights), skill tags, and links (site, repo, case study). Previous/Next buttons move through hives chronologically. Announced with `aria-live`.
- **Contact**: a modal or sheet with email (mailto), social links, and a CV download.
- **Loading**: an HTML hero renders immediately. The 3D chunk is lazy-loaded (`next/dynamic`, `ssr: false`) behind a minimal hex progress indicator.

## 6. Fallback and quality tiers

The capability tier is detected on the client (WebGL2 support plus a GPU heuristic such as `detect-gpu`, then refined at runtime with drei `PerformanceMonitor`):

| Tier | Rendering |
|---|---|
| High | Full `MeshTransmissionMaterial`, post-processing, full bee count, DPR up to 2 |
| Medium | Cheaper physical glass (`MeshPhysicalMaterial` transmission, fewer samples), no post-processing, fewer bees, DPR up to 1.5 |
| Low / no WebGL | Automatic redirect to the `/list/` view, with a notice and an option to try 3D anyway |

`prefers-reduced-motion`: the scene still renders but with no ambient animation, instant camera cuts instead of fly-tos, and `frameloop="demand"`.

## 7. Content model

All content lives in typed TypeScript files under `content/` (for example `content/hives.ts`, `content/skills.ts`, `content/profile.ts`). The build fails on type errors, and a validation unit test checks invariants (unique slugs, valid dates, skill references that resolve).

```ts
type HiveType = 'company' | 'university' | 'project';

interface Hive {
  slug: string;              // URL-safe, unique
  type: HiveType;
  name: string;
  location?: string;
  start: string;             // 'YYYY-MM'
  end?: string;              // omitted = current
  monogram?: string;         // 1–3 chars; defaults to initials of `name`
  summary: string;           // 1–2 sentences
  tiers: Tier[];             // ≥ 1, chronological
  skills: string[];          // Skill ids
  links?: { label: string; href: string }[];
  position?: { q: number; r: number }; // optional hex-grid override
}

interface Tier {
  title: string;             // role, degree or sub-project
  start: string;
  end?: string;
  frames: string[];          // highlights / achievements, 1 per frame
}

interface Skill {
  id: string;
  name: string;
  category: 'language' | 'framework' | 'tool' | 'domain';
}

interface Profile {
  name: string;
  role: string;
  bio: string;
  email: string;
  socials: { label: string; href: string }[];
  cvPath: string;            // '/cv.pdf' (redacted public version)
  languages: { name: string; level: string }[];
  certifications: { name: string; issuer: string; date: string }[];
}
```

Placeholder dataset for development: 2 companies, 1 university, 2 projects, about 12 skills, plus lorem-free but obviously fake names (for example "Example Corp", "Sample University").

### 7.1 Real content inventory

Sources (2026-11-29): the LinkedIn profile page export (the newer source, which includes Veni) and the résumé `cv_its` (Norwegian, older, IT-support oriented). Where the two disagree, **LinkedIn dates and titles win**. The differences are listed at the end of this section.

Owner decision: items marked **TBD** ship in v1 as clearly marked placeholders. Items marked **draft** were written from the owner's description and public information, and need the owner's review before launch.

**Privacy rule.** The site and the repository are public. Do **not** publish the phone number, home address, or any references (third-party names, phones, emails) from the résumé. Do not publish the private résumé PDF either. `/cv.pdf` must be a separate redacted public version (**TBD**, owner to provide).

**Profile**
- Name: Vladyslav Nenchyn
- Role line: Software Developer
- Location: Norway
- Bio (**draft**): "Software developer with 3+ years of experience across .NET, full-stack web apps, low-code and AI solutions, and IT infrastructure. Today I build business apps, automations and AI agents on the Microsoft cloud — Power Platform, Copilot Studio and Azure AI Foundry — backed by hands-on Microsoft 365, Intune and Entra ID operations experience."
- Contact: email (the one on the résumé; owner to confirm it may appear publicly on the site). LinkedIn `https://www.linkedin.com/in/vladyslav-nenchyn/`. Upwork profile URL **TBD**. GitHub **TBD**.
- Languages: Norwegian (fluent), English (fluent), Ukrainian (native), Russian (native).
- Certifications: C# (Basic), HackerRank, 2022-07. Foundations of Project Management & Project Initiation, Google, 2022-05.

**Hives** (chronological)

| slug | type | name | tiers (role · period) | location | skills |
|---|---|---|---|---|---|
| `khnure` | university | Kharkiv National University of Radio Electronics | B.Sc. Software Engineering · 2018-09 → 2022-07; Scrum Master (university internship) · 2021-09 → 2022-01 | Kharkiv, Ukraine | Scrum, Requirements documentation, C# |
| `onereach` | company | OneReach.ai | Solutions Developer · 2022-06 → 2023-06 | Kyiv, Ukraine · on-site | Conversational AI, SQL, REST API, Solution design, Data visualization, Usability testing |
| `kpi` | university | Igor Sikorsky Kyiv Polytechnic Institute | M.Sc. Computer Science · 2022-09 → present (coursework and exams completed, thesis remaining) | Kyiv, Ukraine | **TBD** |
| `archysoft` | company | Archysoft | Full-stack Low-code Developer · 2023-09 → 2024-09 | Kyiv, Ukraine · remote | Bubble.io, AI integration, Stripe, Backend integrations |
| `upwork` | company | Freelance (Upwork) | Freelance IT Consultant · 2024-01 → 2024-07 | Remote | AWS S3, REST API, JavaScript, Automation |
| `vanylven` | company | Vanylven kommune | IT Operations & Support Specialist (IKT, part-time) · 2025-02 → 2026-08 | Fiskå, Norway · on-site | Microsoft 365, Microsoft Intune, Entra ID, Security policies, Networking, Windows client management, Cisco meeting rooms, Pureservice |
| `veni` | company | Veni | IT Consultant · 2026-09 → present | Stavanger, Norway · on-site | Microsoft 365, Power Apps, Power Automate, Copilot Studio, Azure AI Foundry |

**Frames** (one highlight per frame, shown in the hive panel)

- `khnure`
  - Scrum Master for a student development team: planned and facilitated sprint planning, daily stand-ups and retrospectives
  - Improved task distribution and estimation, tracked progress and removed blockers
  - Documented requirements and processes, and ran communication with the client
- `onereach`
  - Supported and extended voice bots and chatbots for customer service in an international team
  - Designed and structured databases using SQL
  - Created, configured and maintained APIs
  - Built diagrams and visualizations for data analysis
- `kpi`
  - Completed the master's coursework and exams; thesis in progress (topic **TBD**)
- `archysoft`
  - AI-powered lead search across about 40 million data points
  - Micro-learning platform with AI integration, supporting video, audio, image and text, for individuals and teams
  - Full development cycle of a New York real-estate search platform, including Stripe payments
  - Optimized and extended an international pet-search platform operating in three European countries
- `upwork`
  - Completed 9 contracts (about 500 hours) with strong client feedback
  - Live-video storage and playback built on AWS S3
  - AI-based learning platform: backend logic and API integrations
  - Performance fixes for existing web applications
  - Notification system for a rental-property platform
- `vanylven`
  - User support for local IT systems and networks
  - Set up and maintained workstations, user accounts and access control
  - Administered Microsoft 365 and rolled out security policies
  - Managed identity and access in Entra ID
  - Device management and compliance with Microsoft Intune
- `veni` (**draft**)
  - Builds business apps and workflow automation with Power Apps and Power Automate on top of Microsoft 365
  - Designs and ships AI agents in Copilot Studio, grounded in organizational data
  - Prototypes and deploys generative AI solutions on Azure AI Foundry
  - Helps clients adopt and govern Microsoft 365

About Veni (from public job listings): a Norwegian technology consultancy with an operations team in Stavanger. Its practice areas include Power Platform, Microsoft 365 / Modern Work, cloud infrastructure, networking, smart buildings and generative AI. Panel context line: "Norwegian tech consultancy — Microsoft cloud, low-code & AI".

**Skill catalog.** The union of the hive skills above plus the résumé's general list: .NET, C#, Azure, SQL, JavaScript, Git, REST API. Each skill must link to at least one hive. The general-list skills attach where they were used (**draft** mapping: .NET and C# → `khnure`/`kpi`, Azure → `veni`, Git → `archysoft`/`upwork`).

**Project hives.** None for now. Archysoft and Upwork deliveries stay as frames. **TBD**: whether any of them, or pet projects with links, should become their own `project` hives.

**Source differences (LinkedIn used):**
- OneReach: LinkedIn 2022-06 → 2023-06; résumé 2022-07 → 2023-09.
- Archysoft: LinkedIn ends 2024-09; résumé ends 2024-07.
- Vanylven: LinkedIn 2025-02 → 2026-08; résumé starts 2025-01 and is open-ended.
- Vanylven title: LinkedIn "IT Operations & Support Specialist (IKT)"; résumé "IKT konsulent".

## 8. Non-functional requirements

- **Performance**: the HTML hero is interactive before the 3D chunk loads. Target 60 fps on a mid-range laptop and 30 fps or more on a recent phone at the medium tier. Instancing for cells, bees and flowers. No uncompressed textures over 1 MB. The HDRI is 1k or smaller.
- **Accessibility**: every 3D interaction has a keyboard and screen-reader path. The 2D list contains 100% of the content. Text on glass overlays meets WCAG AA contrast. Focus is visible.
- **SEO**: per-route metadata, a static Open Graph image, `sitemap.xml`, JSON-LD `Person`. Hive pages are pre-rendered with their text in HTML.
- **Browsers**: latest Chrome, Safari, Firefox and Edge, plus iOS Safari and Android Chrome.

## 9. Quality and verification

- ESLint and TypeScript strict, both enforced in CI.
- Vitest unit tests: layout function, height and duration scaling, tier detection, content validation.
- Playwright smoke tests: the home page loads, a hive opens via keyboard, `/hives/[slug]/` renders, and with WebGL disabled the page falls back to the list.
- The CI workflow runs lint → typecheck → test → build → e2e on every PR and on `main` (e2e is sharded across parallel runners). Deploys happen only when a release-please release PR is merged: the new `vX.Y.Z` tag is built and deployed.

## 10. Out of scope (v1)

Blog, CMS, analytics, i18n, dark/light theme switching, sound.

## 11. Open questions

1. ~~Repository name~~ Decided: `portfolio` → `<user>.github.io/portfolio/`. A custom domain can be added later (it would drop the `basePath`).
2. ~~Accent color~~ Decided: ice blue (`#A8DCF0` baseline).
3. Remaining content gaps: see the **TBD** and **draft** items in 7.1 (redacted public CV, Upwork and GitHub URLs, public email confirmation, KPI thesis topic, project hives, review of the Veni draft and the bio).
4. ~~Logos~~ Decided: engraved monograms only.

## 12. Implementation notes (deviations from the sections above)

Decided during implementation on 2026-11-29. Each one keeps the intent of the spec.

- **Glass material (4.4, 6).** All tiers use three's built-in `MeshPhysicalMaterial` transmission, which renders one shared transmission pass, instead of drei `MeshTransmissionMaterial`, which adds a render pass per object. The medium tier samples glass at half resolution (`transmissionResolutionScale = 0.5`). Combs, bees and the ground are opaque, because transmissive meshes cannot see each other.
- **Lighting (4.4).** Reflections come from an environment built out of drei `Lightformer`s, not from an HDRI file. Nothing is downloaded.
- **Quality detection (6).** A WebGL2 probe plus a renderer-string heuristic (software rasterisers count as low). `detect-gpu` is not used because it fetches benchmark data from a CDN. The tier is fixed for the session; under sustained load only the resolution scales down and back up (see 12.5 and [ADR 0007](adr/0007-scale-resolution-not-tier-at-runtime.md)). `?quality=high|medium|low` pins the tier, which E2E tests and debugging use.
- **No-WebGL fallback (6).** On `/`, the list view renders inline with a notice and a "Try 3D anyway" button, instead of redirecting to `/list/`.
- **Keyboard path (4.2).** A visible "hive dock" (chronological chips at the bottom) is the Tab path into the scene. Focusing or hovering a chip mirrors onto the hive.
- **Frames (4.3).** Frames from the selected tier slide out sideways and fan out next to the hive like cards. Hovering a frame highlights the matching highlight in the panel, and the other way round.
- **Routing.** The 3D scene lives in the `(apiary)` route-group layout, so the canvas persists across `/`, `/hives/[slug]/` and `/list/`. The URL is the single source of truth for the open hive. The hive panel *is* the server-rendered `/hives/[slug]/` page.
- **SEO (8).** No `robots.txt`: it would be served at `/portfolio/robots.txt`, which crawlers ignore. The sitemap uses `NEXT_PUBLIC_SITE_URL`, which CI sets from the repository owner. No Open Graph image yet.
- **Freshness.** "Present" resolves to the build month. The release workflow redeploys the latest release monthly.
- **CV.** The CV link is hidden while `profile.cvPath` is `null`.

### 12.1 Premium scene ("Gallery glass", 2026-11-30)

- **Hives.** Bevelled hex prisms (`ExtrudeGeometry`) on a gallery pedestal. Each tier is a clear glass window between two sandblasted bands, so the "frost" comes from the bands, not a global blur. Caps are brushed metal (companies) or stone (universities). Each hive carries a monochrome logo inlay on the cap and a dark nameplate with crisp MSDF text: drei `Text` with self-hosted Geist (`public/fonts`).
- **Comb.** Real instanced hex cells at a fixed cell size, used only for frames that are lifted and seen up close. Frames parked inside hives use a texture tile with the exact same lattice period. Both are cheap and neither stretches.
- **Hive selection.** When a hive opens, the others sink until their lids sit at floor level. Click a lid to raise that hive and lower the previously open one. Closing the detail view raises every hive.
- **Light and camera.**
  - AgX tone mapping and light-former strips that give the glass edge highlights.
  - Contact shadows from hives only: bees and flowers sit on `DECOR_LAYER`.
  - Camera: 30° FOV, the close-up pitched 32° down.
- **Quality.** The medium tier drops anisotropy and clearcoat and samples transmission at 0.5. On the high tier, the bloom has been guarded against NaN (flat-shaded logo inlays).
- **Assets.** Logos (companies, universities) and technology icons are normalised by `scripts/normalize-logo.py` into safe `currentColor` SVGs. In 2D they are tinted through CSS masks. The portrait is a metadata-free 480 px WebP.
- **Screenshots.** `?shot=1` freezes motion and sets `data-shot-ready`; `node scripts/shots.mjs <dir>` captures overview, close-ups and mobile on the real GPU.

### 12.2 Achievement frames and contact shadows

- Opening a hive slides one comb frame out to its left and keeps the logo on the lid visible.
- Select an achievement or click its frame to zoom in and read the full text on a matte insert in the comb. Back to hive or Escape restores the wider view.
- Hives share a soft hexagonal contact-shadow texture. The shadows follow their bases during transitions and require no extra scene passes.

### 12.3 Hive lids and duration

- The nameplate sits on the front face of the lid, below the logo inlay. Company lids have a flat metal overhang, university lids have a tapered stone top, and project lids use an open ring.
- The hive body grows with the total active months. Overlapping periods count once and gaps leave the height unchanged.
- A current workplace has a blue lid and a status label on its nameplate and detail page.

### 12.4 Floor and lighting

- ~~A thin circular floor grounds the hives and flowers.~~ Replaced by the frosted meadow (12.5). Warm light sits inside the base of each standing hive and gives the silver combs a gold reflection.
- Flower centers and bases share instanced lighting. ~~Solid arcs connect flowers and the hives that use those skills.~~ Replaced by ground light trails (12.5).

### 12.5 Frosted meadow and ground light (2026-12-01)

Spec: [specs/2026-12-frosted-meadow.md](specs/2026-12-frosted-meadow.md).

- **Meadow (4.4, 4.5).** The apiary stands on an endless frosted meadow in the ice palette: a fogged ground with grass painted into a generated texture, and instanced 3D grass on the high tier that thins out towards its rim and under plinths and flower feet. Fog starts just behind the apiary at any framing distance, so there is no visible edge. The medium tier has no 3D grass, because SwiftShader (the CI proxy for weak devices) pays for every blade twice, once more in the transmission pass.
- **Skill links (4.6).** Instead of bee trails or arcs in the air, hovering a hive or a flower draws thin strips of warm light inlaid in the ground, from the hive's plinth to each flower, in the spirit of LED strips set into city paving. Each strip is one long S-sweep or arc, never a wiggle, and all strips of a hive swing the same way, so they leave it as a bundle and fan out. Lit flowers burn brighter in the same warm light and show their skill name; the hovered flower keeps the richer tooltip with its hives. (Revised the same day from wavy white lines, which read as noodles.)
- **Selection light.** The hexagon under a hovered, focused or open hive is a white light strip instead of ice blue. Ice blue stays the UI accent and marks the current workplace.
- **Overview camera.** The overview pose is fitted to the viewport (`overviewPose`): every hive fits between the header and the dock, centred in that stage. Portrait screens look down more steeply (38° instead of 27°), so their top third is not empty sky. The pose re-fits when the layout class changes (phone or desktop, portrait or landscape).
- **Quality at runtime (6).** The tier never changes after start-up. A governor scales the DPR down after sustained slow frames and back up with headroom ([ADR 0007](adr/0007-scale-resolution-not-tier-at-runtime.md)). This fixes the high tier dropping to medium, and staying there, after zooming into a hive on a 120 Hz laptop.

### 12.6 Bees, list and intro (2026-11-30)

- **Bee stanzas (4.5).** Tapping a bee pauses its flight and shows a short stanza (`content/beeVerses.ts`) in a bubble next to it. Tapping again shows a different stanza. The bubble closes with its × button, Escape, a click elsewhere or after 18 seconds. Stanzas are shown, never read aloud.
- **List view.** Switching to List fades the 3D stage out and pauses it without resizing the canvas, so switching back is instant. The list groups skills into platforms, practices, languages and frameworks, and tools, and lists languages and certificates.
- **Intro.** The intro is remembered per session, so a returning visitor lands on the apiary without the intro flashing first.
