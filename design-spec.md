# Design Spec — Muslim World Globe (muslim-world)

Interactive 3D globe displaying real-time Muslim news as location nodes.
Rotate globe → hover/click node → scrollable news cards for that city/region.

---

## 1. Purpose

A single-page immersive experience that shows what's happening across the Muslim world in real-time. News isn't a list — it's a living map. Every story has a place. Every city has a voice.

**Core experience:**
- Dark 3D globe rotates slowly on load
- Glowing nodes pulse on cities with active news
- Hover a node → mini preview (headline + category badge)
- Click a node → slide-in card panel with scrollable news feed for that location
- Category filters narrow what's visible on the globe
- Language toggle: English / Arabic / Bahasa / Turkish / Urdu

---

## 2. Content Architecture

### 2.1 Globe Layer

```
┌──────────────────────────────────────────────────────┐
│  ┌─ Filter Bar ──────────────────────────────────┐  │
│  │  [All] [Politics] [Humanitarian] [Culture]    │  │
│  │  [Tech] [Economy] [Education] [Climate]       │  │
│  └───────────────────────────────────────────────┘  │
│                                                       │
│                    ┌──────────┐                       │
│               ╭────│  GLOBE   │────╮                  │
│              │     │ (rotate) │    │                  │
│              │     └──────────┘    │                  │
│        [node]●                 ●[node]                │
│           Ankara            Islamabad                 │
│     ●[node]     ●[node]          ●[node]             │
│    Cairo      Riyadh         Jakarta                  │
│              │                    │                   │
│              ╰────────────────────╯                   │
│                                                       │
│  ┌─ Stats Bar ───────────────────────────────────┐  │
│  │  🌍 47 Cities  📰 1,283 Stories  ⏱ Live      │  │
│  └───────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
```

### 2.2 Node → Card Panel

```
┌──────────────────────────────────────────────────────┐
│                                                       │
│          ╭──── GLOBE (dimmed) ────╮                  │
│          │                        │                  │
│          ╰────────────────────────╯                  │
│                                                       │
│  ┌─ Card Panel (right slide-in) ──────────────────┐ │
│  │  ◉ Istanbul, Turkey              [✕]           │ │
│  │  ─────────────────────────────────────────     │ │
│  │                                                 │ │
│  │  ┌─ Card ─────────────────────────────────┐   │ │
│  │  │  [Politics] 2h ago                     │   │ │
│  │  │  Turkey Negotiates New Trade Route     │   │ │
│  │  │  With Central Asian Nations            │   │ │
│  │  │  Source: TRT World                     │   │ │
│  │  │  ─────────────────────────────────     │   │ │
│  │  │  [Read Full →]                         │   │ │
│  │  └────────────────────────────────────────┘   │ │
│  │                                                 │ │
│  │  ┌─ Card ─────────────────────────────────┐   │ │
│  │  │  [Culture] 5h ago                      │   │ │
│  │  │  Istanbul Hosts Islamic Art            │   │ │
│  │  │  Exhibition Featuring 200 Artists      │   │ │
│  │  │  Source: Daily Sabah                   │   │ │
│  │  │  ─────────────────────────────────     │   │ │
│  │  │  [Read Full →]                         │   │ │
│  │  └────────────────────────────────────────┘   │ │
│  │                                                 │ │
│  │  [Load more stories...]                        │ │
│  └─────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

### 2.3 News Categories

| Category | Color | Icon | Description |
|----------|-------|------|-------------|
| Politics | `#E74C3C` red | 🏛 | Government, elections, diplomacy, conflict |
| Humanitarian | `#F39C12` amber | 🤲 | Aid, refugees, crises, relief efforts |
| Culture | `#9B59B6` purple | 🕌 | Arts, heritage, festivals, education |
| Economy | `#2ECC71` green | 💰 | Trade, business, markets, development |
| Technology | `#3498DB` blue | 💡 | Innovation, startups, digital, science |
| Education | `#1ABC9C` teal | 📚 | Universities, research, literacy |
| Climate | `#27AE60` forest | 🌿 | Environment, water, sustainability |

### 2.4 Data Model

```typescript
// City node on the globe
interface CityNode {
  id: string;
  name: string;
  country: string;
  continent: string;
  lat: number;
  lng: number;
  population?: number;
  timezone: string;
  sources: NewsSource[];
  storyCount: number;
  lastUpdated: string;
}

// Individual news story
interface NewsStory {
  id: string;
  cityId: string;
  title: string;
  summary: string;
  content?: string;
  url: string;
  source: string;
  sourceLogo?: string;
  category: Category;
  publishedAt: string;
  fetchedAt: string;
  imageUrl?: string;
  language: string;
}

// News source (RSS feed)
interface NewsSource {
  id: string;
  name: string;
  url: string;           // RSS feed URL
  country: string;
  language: string;
  logo?: string;
  reliability: number;   // 1-5 rating
  categories: Category[];
}

type Category = 'politics' | 'humanitarian' | 'culture' | 'economy' | 'technology' | 'education' | 'climate';
```

---

## 3. News Sources — Global Coverage

### 3.1 Africa

| City | Source | RSS URL | Language | Categories |
|------|--------|---------|----------|------------|
| **Cairo, Egypt** | Al Ahram English | `english.ahram.org.eg/rss` | EN | politics, culture |
| | Egypt Today | `egypttoday.com/rss` | EN | politics, economy |
| | Egypt Independent | `egyptindependent.com/feed/` | EN | politics, humanitarian |
| **Casablanca, Morocco** | Morocco World News | `moroccoworldnews.com/feed/` | EN | politics, culture |
| | Le Matin | `lematin.ma/feed/` | FR | politics, economy |
| **Nairobi, Kenya** | The East African | `theeastafrican.co.ke/tea/rss` | EN | politics, economy |
| **Lagos, Nigeria** | Premium Times | `premiumtimesng.com/feed/` | EN | politics, economy |
| | Vanguard | `vanguardngr.com/feed/` | EN | politics, humanitarian |
| **Khartoum, Sudan** | Dabanga Radio TV | `dabangasudan.com/en/feed/` | EN | humanitarian |
| **Johannesburg, South Africa** | News24 Islam | `news24.com/Topics/Islam` | EN | culture |
| **Tunis, Tunisia** | Tunis Afrique Presse | `tap.info.tn/en/rss` | EN | politics |
| **Algiers, Algeria** | Algeria Press Service | `aps.dz/en/rss` | EN | politics |
| **Dakar, Senegal** | Dakaractu | `dakaractu.com/feed/` | FR | politics, culture |
| **Addis Ababa, Ethiopia** | Addis Fortune | `addisfortune.news/feed/` | EN | economy |

### 3.2 Asia

| City | Source | RSS URL | Language | Categories |
|------|--------|---------|----------|------------|
| **Istanbul, Turkey** | TRT World | `trtworld.com/rss` | EN | politics, culture |
| | Daily Sabah | `dailysabah.com/rssFeed/main` | EN | politics, economy |
| | Anadolu Agency | `aa.com.tr/en/rss/default` | EN | politics, humanitarian |
| **Ankara, Turkey** | Hürriyet Daily News | `hurriyetdailynews.com/rss` | EN | politics |
| **Riyadh, Saudi Arabia** | Arab News | `arabnews.com/rss` | EN | politics, economy |
| | Saudi Gazette | `saudigazette.com.sa/rss` | EN | economy, culture |
| **Dubai, UAE** | Gulf News | `gulfnews.com/rss` | EN | economy, culture |
| | The National | `thenationalnews.com/rss` | EN | politics, technology |
| | Khaleej Times | `khaleejtimes.com/rss` | EN | economy, technology |
| **Doha, Qatar** | Al Jazeera | `aljazeera.com/xml/rss/all.xml` | EN | politics, humanitarian |
| | The Peninsula | `thepeninsulaqatar.com/rss` | EN | economy |
| **Islamabad, Pakistan** | Dawn | `dawn.com/feed/` | EN | politics, humanitarian |
| | The News International | `thenews.com.pk/rss` | EN | politics, economy |
| | Geo News | `geo.tv/rss/1` | EN | politics |
| | Express Tribune | `tribune.com.pk/rss` | EN | economy, culture |
| **Lahore, Pakistan** | Daily Times | `dailytimes.com.pk/rss` | EN | politics |
| **Karachi, Pakistan** | Dawn News | `dawnnews.tv/rss` | UR | politics |
| **Kuala Lumpur, Malaysia** | The Star | `thestar.com.my/rss/News` | EN | politics, economy |
| | Malay Mail | `malaymail.com/rss` | EN | politics, culture |
| | Bernama | `bernamaradio.com.my/rss` | EN | politics |
| **Jakarta, Indonesia** | Jakarta Post | `thejakartapost.com/feed/` | EN | politics, economy |
| | Kompas | `regional.kompas.com/rss` | ID | politics, culture |
| | Tempo | `tempo.co/en/rss` | EN | politics |
| | Antara News | `en.antaranews.com/rss` | EN | politics, economy |
| **Medan, Indonesia** | Bisnis Indonesia | `bisnis.com/rss` | ID | economy |
| **Bangkok, Thailand** | Bangkok Post | `bangkokpost.com/rss/data.xml` | EN | politics |
| **Manila, Philippines** | Philippine Star | `philstar.com/rss` | EN | politics |
| **New Delhi, India** | The Hindu | `thehindu.com/rss/` | EN | politics |
| | NDTV | `ndtv.com/rss/feed` | EN | politics |
| | Aligarh Muslim University | `amu.ac.in/rss` | EN | education |
| **Mumbai, India** | Times of India | `timesofindia.indiatimes.com/rssfeedstopstories.cms` | EN | politics |
| **Dhaka, Bangladesh** | Daily Star | `thedailystar.net/rss.xml` | EN | politics, humanitarian |
| | Prothom Alo | `prothomalo.com/rss` | BN | politics, culture |
| **Colombo, Sri Lanka** | Daily Mirror | `dailymirror.lk/rss` | EN | politics |
| **Kabul, Afghanistan** | TOLO News | `tolonews.com/rss` | EN | politics, humanitarian |
| **Tehran, Iran** | Tehran Times | `tehrantimes.com/rss` | EN | politics |
| | Press TV | `presstv.ir/RSS` | EN | politics |
| **Baghdad, Iraq** | Rudaw | `rudaw.net/english/rss` | EN | politics, humanitarian |
| | Al Monitor | `al-monitor.com/rss` | EN | politics |
| **Beirut, Lebanon** | The Daily Star | `dailystar.com.lb/rss.aspx` | EN | politics |
| | L'Orient Le Jour | `lorientlejour.com/rss` | FR | politics |
| **Amman, Jordan** | Jordan Times | `jordantimes.com/feed/` | EN | politics |
| **Ramallah, Palestine** | WAFA News | `wafa.ps/en/rss` | EN | politics, humanitarian |
| | Al-Hayat Al-Jadida | `alhayat.com/rss` | AR | politics |

### 3.3 Europe

| City | Source | RSS URL | Language | Categories |
|------|--------|---------|----------|------------|
| **London, UK** | Middle East Eye | `middleeasteye.net/rss` | EN | politics, humanitarian |
| | The National (UK edition) | `thenationalnews.com/arc/outboundfeeds/rss/` | EN | politics |
| | Muslim News | `muslimnews.co.uk/feed/` | EN | culture |
| **Paris, France** | Le Monde (English) | `lemonde.fr/en/rss/` | EN | politics |
| | RFI | `rfi.fr/en/rss` | EN | politics |
| **Berlin, Germany** | DW (Deutsche Welle) | `dw.com/en/rss` | EN | politics |
| **Brussels, Belgium** | Brussels Times | `brusselstimes.com/rss` | EN | politics |
| **Moscow, Russia** | TASS English | `tass.com/rss/v2.xml` | EN | politics |
| | RT | `rt.com/rss/` | EN | politics |
| **Vienna, Austria** | The Local | `thelocal.com/rss` | EN | politics |
| **Madrid, Spain** | El País English | `english.elpais.com/rss/` | EN | politics |
| **Rome, Italy** | ANSA English | `ansa.it/english/rss.xml` | EN | politics |
| **The Hague, Netherlands** | Dutch News | `dutchnews.nl/rss/` | EN | politics |
| **Stockholm, Sweden** | The Local Sweden | `thelocal.com/se/rss` | EN | politics |
| **Geneva, Switzerland** | SWI swissinfo | `swissinfo.ch/english/rss` | EN | politics |

### 3.4 Americas

| City | Source | RSS URL | Language | Categories |
|------|--------|---------|----------|------------|
| **Washington DC, USA** | Al Monitor | `al-monitor.com/rss` | EN | politics |
| | Foreign Policy | `foreignpolicy.com/feed/` | EN | politics |
| | Brookings (Saban Center) | `brookings.edu/topic/islam/feed/` | EN | politics |
| **New York, USA** | The New York Times (World) | `rss.nytimes.com/services/xml/rss/nyt/MiddleEast.xml` | EN | politics |
| | Al Jazeera America | `aljazeera.com/xml/rss/all.xml` | EN | politics |
| **Toronto, Canada** | Toronto Star | `thestar.com/rss/` | EN | politics |
| | CBC World | `cbc.ca/cmlink/rss-world` | EN | politics |
| **São Paulo, Brazil** | Folha de S.Paulo | `feeds.folha.uol.com.br/mundo/rss091.xml` | PT | politics |
| **Mexico City, Mexico** | El Universal | `eluniversal.com.mx/rss/` | ES | politics |
| **Buenos Aires, Argentina** | Buenos Aires Times | `batimes.com.ar/rss` | EN | politics |
| **Lima, Peru** | Peru Reports | `perureports.com/feed/` | EN | politics |

### 3.5 Oceania

| City | Source | RSS URL | Language | Categories |
|------|--------|---------|----------|------------|
| **Sydney, Australia** | SBS World | `sbs.com.au/news/world/rss` | EN | politics |
| | ABC Australia | `abc.net.au/news/feed/2942460/rss.xml` | EN | politics |
| **Wellington, New Zealand** | NZ Herald | `nzherald.co.nz/rss/` | EN | politics |

---

## 4. Technical Architecture

### 4.1 Tech Stack

| Component | Technology | Why |
|-----------|-----------|-----|
| **3D Globe** | Globe.gl (Three.js wrapper) | Purpose-built globe viz, gl-clusters for node density, fast |
| **Framework** | React + Vite | Component architecture, fast dev, ecosystem |
| **State** | Zustand | Lightweight, no boilerplate |
| **Styling** | Tailwind CSS | Utility-first, dark mode native |
| **Backend API** | Node.js + Express | RSS fetching, caching, aggregation |
| **Database** | SQLite (Prisma ORM) | Lightweight, same pattern as dolabill |
| **RSS Parser** | feed-parser | Standard RSS/Atom parsing |
| **Cache** | Node memory + SQLite | 15-min feed refresh cycle |
| **Hosting** | Vercel (frontend) + bimasketch (API) | Static + API separation |
| **Domain** | muslimworld.bimasketch.com | Subdomain on existing server |

### 4.2 System Architecture

```
┌─────────────────────────────────────────────────────┐
│                    CLIENT                             │
│  React + Vite + Globe.gl + Tailwind                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │ Globe     │  │ Filter   │  │ Card Panel       │  │
│  │ Component │  │ Bar      │  │ (slide-in)       │  │
│  └────┬─────┘  └────┬─────┘  └────────┬─────────┘  │
│       │              │                  │             │
│       └──────────────┴──────────────────┘             │
│                      │                                │
└──────────────────────┼────────────────────────────────┘
                       │ fetch
                       ▼
┌─────────────────────────────────────────────────────┐
│                  API SERVER                           │
│  Node.js + Express (bimasketch :3080)                │
│  ┌──────────────────────────────────────────────┐   │
│  │  /api/cities        → all city nodes          │   │
│  │  /api/cities/:id    → city + stories          │   │
│  │  /api/stories       → all stories (paginated) │   │
│  │  /api/stories/:id   → single story            │   │
│  │  /api/categories    → category list            │   │
│  │  /api/stats         → global stats             │   │
│  │  /api/search?q=     → search stories           │   │
│  └──────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────┐   │
│  │  RSS Fetcher (cron: every 15 min)             │   │
│  │  Parse feeds → deduplicate → store in SQLite   │   │
│  └──────────────────────────────────────────────┘   │
│                       │                              │
│                       ▼                              │
│  ┌──────────────────────────────────────────────┐   │
│  │  SQLite DB                                     │   │
│  │  cities | stories | sources | fetch_log       │   │
│  └──────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

### 4.3 Directory Structure

```
/var/www/muslim-world/
├── client/                     # React frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Globe/
│   │   │   │   ├── GlobeView.tsx        # Main 3D globe
│   │   │   │   ├── GlobeNode.tsx        # Individual node marker
│   │   │   │   ├── NodeTooltip.tsx      # Hover mini-preview
│   │   │   │   └── useGlobeControls.ts  # Rotate, zoom, auto-spin
│   │   │   ├── Panel/
│   │   │   │   ├── CardPanel.tsx        # Slide-in news panel
│   │   │   │   ├── StoryCard.tsx        # Individual story card
│   │   │   │   └── StoryList.tsx        # Scrollable story list
│   │   │   ├── Filters/
│   │   │   │   ├── CategoryBar.tsx      # Category filter pills
│   │   │   │   └── SearchBar.tsx        # Story search
│   │   │   ├── Layout/
│   │   │   │   ├── Header.tsx           # Logo + nav
│   │   │   │   ├── StatsBar.tsx         # Live stats (cities, stories)
│   │   │   │   └── Footer.tsx           # Credits + links
│   │   │   └── UI/
│   │   │       ├── Badge.tsx            # Category badge
│   │   │       ├── Loading.tsx          # Globe loading spinner
│   │   │       └── ThemeToggle.tsx      # Dark/light (default: dark)
│   │   ├── hooks/
│   │   │   ├── useCities.ts             # Fetch city nodes
│   │   │   ├── useStories.ts            # Fetch stories by city
│   │   │   └── useFilteredNodes.ts      # Category filter logic
│   │   ├── store/
│   │   │   └── useStore.ts              # Zustand global state
│   │   ├── api/
│   │   │   └── client.ts                # API fetch wrapper
│   │   ├── utils/
│   │   │   ├── geo.ts                   # Lat/lng helpers
│   │   │   ├── time.ts                  # Relative time ("2h ago")
│   │   │   └── colors.ts               # Category color map
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css                    # Tailwind imports
│   ├── public/
│   │   ├── globe-texture/               # Earth textures
│   │   │   ├── earth-dark.jpg           # Dark earth texture
│   │   │   ├── earth-night.jpg          # Night lights
│   │   │   └── earth-bump.jpg           # Terrain bump map
│   │   └── favicon.svg
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── tsconfig.json
├── server/                     # Node.js API
│   ├── src/
│   │   ├── routes/
│   │   │   ├── cities.ts
│   │   │   ├── stories.ts
│   │   │   ├── categories.ts
│   │   │   ├── stats.ts
│   │   │   └── search.ts
│   │   ├── services/
│   │   │   ├── rss-fetcher.ts           # RSS feed parser
│   │   │   ├── city-matcher.ts          # Match articles → cities
│   │   │   ├── deduplicator.ts          # Title similarity dedup
│   │   │   └── scheduler.ts             # 15-min cron cycle
│   │   ├── data/
│   │   │   ├── cities.json              # All city coordinates
│   │   │   ├── sources.json             # RSS feed registry
│   │   │   └── seed-categories.json     # Category definitions
│   │   ├── db/
│   │   │   ├── schema.prisma            # Database schema
│   │   │   └── migrations/
│   │   ├── utils/
│   │   │   ├── logger.ts
│   │   │   └── cache.ts
│   │   ├── app.ts                       # Express app
│   │   └── index.ts                     # Server entry
│   ├── package.json
│   └── tsconfig.json
├── design-spec.md              # This file
└── README.md
```

---

## 5. UI Design System

### 5.1 Color Palette

```
Primary Background:    #0A0A0F  (near-black)
Globe Background:      #0D1117  (dark navy)
Node Glow Default:     #F59E0B  (amber/gold — Islamic gold)
Node Glow Politics:    #EF4444  (red)
Node Glow Humanitarian:#F59E0B  (amber)
Node Glow Culture:     #A855F7  (purple)
Node Glow Economy:     #22C55E  (green)
Node Glow Technology:  #3B82F6  (blue)
Node Glow Education:   #14B8A6  (teal)
Node Glow Climate:     #16A34A  (forest green)
Card Background:       #111827  (dark gray-900)
Card Border:           #1F2937  (dark gray-800)
Card Hover:            #1E293B  (slate-800)
Text Primary:          #F9FAFB  (gray-50)
Text Secondary:        #9CA3AF  (gray-400)
Text Muted:            #6B7280  (gray-500)
Accent:                #D4A853  (Islamic gold — headings, highlights)
Panel Background:      #0F172A  (slate-900)
```

### 5.2 Typography

| Element | Font | Size | Weight |
|---------|------|------|--------|
| Logo | Playfair Display | 24px | 700 |
| Globe stats | Inter | 14px | 500 |
| Card headline | Inter | 16px | 600 |
| Card summary | Inter | 14px | 400 |
| Card meta | Inter | 12px | 400 |
| Filter pills | Inter | 13px | 500 |
| Category badge | Inter | 11px | 600 (uppercase) |
| City tooltip | Inter | 14px | 600 |

### 5.3 Node Behavior

```
Default state:
  - Pulsing glow ring (subtle, 2s cycle)
  - Glow color = category of top story
  - Size proportional to story count (min 4px, max 16px)

Hover state:
  - Glow intensifies (2x brightness)
  - Tooltip appears: city name + story count + top headline
  - Globe auto-rotation pauses

Click state:
  - Node pulses once (ripple effect)
  - Globe rotates to center on node
  - Card panel slides in from right
  - Background globe dims (opacity 0.4)

Active (panel open):
  - Selected node: bright solid dot
  - Other nodes: dimmed (opacity 0.3)
  - Close panel → all nodes restore
```

### 5.4 Card Panel Behavior

```
Slide-in from right:
  - Width: 400px (desktop), 100% (mobile)
  - Background: #0F172A with backdrop-blur
  - Header: City name + country flag + story count
  - Scrollable card list (virtual scroll for 100+ stories)
  - Each card: category badge → title → summary → source + time → "Read Full" link
  - Lazy load: first 10 stories, then load on scroll

Mobile (≤768px):
  - Full-screen overlay (slide up from bottom)
  - Swipe down to dismiss
  - Touch-friendly card spacing (min 48px tap targets)
```

---

## 6. Globe Configuration

### 6.1 Globe.gl Settings

```typescript
const globeConfig = {
  // Globe appearance
  globeImageUrl: '/globe-texture/earth-dark.jpg',
  bumpImageUrl: '/globe-texture/earth-bump.jpg',
  backgroundImageUrl: '',  // transparent — dark bg from CSS
  
  // Atmosphere
  showAtmosphere: true,
  atmosphereColor: '#D4A853',    // golden glow
  atmosphereAltitude: 0.15,
  
  // Auto-rotation
  autoRotate: true,
  autoRotateSpeed: 0.3,          // slow, contemplative
  
  // Points (nodes)
  pointsMerge: false,
  pointsLat: 'lat',
  pointsLng: 'lng',
  pointsAltitude: 0.01,          // slightly above surface
  pointsRadius: (d) => getRadius(d.storyCount),  // 0.3-1.2 deg
  pointsColor: (d) => getCategoryColor(d.category),
  pointsResolution: 12,
  pointsCircularBandResolution: 32,
  
  // Labels (city names on hover)
  labelsLat: 'lat',
  labelsLng: 'lng',
  labelText: 'name',
  labelSize: 1.5,
  labelDotRadius: 0,
  labelAltitude: 0.015,
  labelResolution: 2,
  
  // Rings (pulse animation)
  ringsLat: 'lat',
  ringsLng: 'lng',
  ringsMaxRadius: 3,
  ringsPropagationSpeed: 2,
  ringsRepeatPeriod: 1000,
  
  // Camera
  pointOfView: { lat: 20, lng: 45, altitude: 2.5 },  // Center on Middle East
  width: window.innerWidth,
  height: window.innerHeight,
};
```

### 6.2 Earth Textures

Source dark earth texture from:
- NASA Blue Marble: `https://eoimages.gsfc.nasa.gov/images/imagerecords/73000/73909/world.topo.bathy.200412.3x5400x2700.jpg`
- Dark theme: Apply CSS `filter: brightness(0.4) saturate(0.3) sepia(0.3)` or use pre-processed dark texture
- Night lights overlay: `https://eoimages.gsfc.nasa.gov/images/imagerecords/144000/144898/BlackMarble_2016_01deg.jpg`

---

## 7. API Endpoints

### 7.1 Routes

```
GET  /api/cities                    → All cities with story counts
GET  /api/cities/:id                → Single city + stories
GET  /api/cities/:id/stories        → Stories for city (paginated)
GET  /api/stories                   → All stories (paginated, filterable)
GET  /api/stories/:id               → Single story detail
GET  /api/categories                → Category list with counts
GET  /api/stats                     → Global stats (cities, stories, sources)
GET  /api/search?q=                 → Full-text search
GET  /api/health                    → API health check
```

### 7.2 Query Parameters

```
GET /api/stories?
  category=politics&
  city=istanbul&
  country=turkey&
  continent=asia&
  language=en&
  from=2026-07-20&
  to=2026-07-25&
  page=1&
  limit=20&
  sort=newest|oldest|popular
```

### 7.3 Response Shape

```json
{
  "cities": [
    {
      "id": "istanbul",
      "name": "Istanbul",
      "country": "Turkey",
      "countryCode": "TR",
      "continent": "Asia",
      "lat": 41.0082,
      "lng": 28.9784,
      "storyCount": 23,
      "lastUpdated": "2026-07-25T14:30:00Z",
      "topHeadlines": [
        "Turkey Negotiates New Trade Route",
        "Istanbul Hosts Islamic Art Exhibition"
      ],
      "categories": ["politics", "culture", "economy"]
    }
  ],
  "total": 47,
  "page": 1,
  "hasMore": false
}
```

---

## 8. RSS Fetching Strategy

### 8.1 Fetch Cycle

```
Every 15 minutes:
  1. Read sources.json (all RSS feeds)
  2. For each source:
     a. Fetch RSS feed (timeout: 10s)
     b. Parse with feed-parser
     c. Filter: last 24 hours only
     d. Extract: title, link, summary, pubDate, source name
     e. Match to city (source → city mapping)
     f. Assign category (keyword matching)
  3. Deduplicate (title similarity > 80% = same story)
  4. Store new stories in SQLite
  5. Update city story counts
  6. Log fetch cycle (sources attempted, succeeded, failed)
```

### 8.2 Category Detection (Keyword Matching)

```typescript
const categoryKeywords = {
  politics: ['election', 'government', 'parliament', 'minister', 'president',
             'conflict', 'war', 'sanctions', 'diplomacy', 'treaty', 'referendum',
             'protest', 'opposition', 'coalition', 'coup', 'military'],
  humanitarian: ['refugee', 'displacement', 'crisis', 'aid', 'relief', 'famine',
                 'earthquake', 'flood', 'disaster', 'UNHCR', 'Red Crescent',
                 'humanitarian', 'shelter', 'evacuation', 'casualties'],
  culture: ['festival', 'heritage', 'art', 'exhibition', 'museum', 'music',
            'film', 'architecture', 'Ramadan', 'Eid', 'mosque', 'madrasa',
            'calligraphy', 'Islamic art', 'literature', 'poetry'],
  economy: ['trade', 'market', 'investment', 'GDP', 'oil', 'OPEC', 'stock',
            'business', 'startup', 'infrastructure', 'development', 'bank',
            'finance', 'inflation', 'export', 'import', 'billion'],
  technology: ['tech', 'AI', 'startup', 'digital', 'cyber', 'innovation',
               'app', 'data', '5G', 'space', 'satellite', 'research'],
  education: ['university', 'school', 'student', 'research', 'academic',
              'scholarship', 'literacy', 'curriculum', 'professor', 'degree'],
  climate: ['climate', 'environment', 'water', 'drought', 'sustainability',
            'renewable', 'solar', 'deforestation', 'pollution', 'carbon']
};
```

### 8.3 City Matching Logic

```
Priority 1: Source is city-specific (e.g., "Daily Sabah" → Istanbul)
Priority 2: Title contains city name (e.g., "Cairo summit" → Cairo)
Priority 3: Country match from source country field
Priority 4: Default to source's primary city
```

---

## 9. Performance Targets

| Metric | Target | Strategy |
|--------|--------|----------|
| Globe FPS | 60fps | WebGL, instanced rendering, node decimation |
| Initial load | <3s | Code splitting, lazy globe init |
| API response | <200ms | SQLite queries + in-memory cache |
| RSS cycle | <5 min | Parallel fetch, 10s timeout per feed |
| Node count | 47 cities | Cluster if >100 (force-directed) |
| Stories/month | ~50K | SQLite handles easily |
| Mobile score | >90 Lighthouse | Static assets, no SSR needed |

---

## 10. Mobile Design

### 10.1 Responsive Breakpoints

```
Desktop:  ≥1024px  → Full globe + side panel (400px)
Tablet:   768-1023px → Full globe + bottom panel (50vh)
Mobile:   ≤767px   → Full-screen globe + full-screen overlay
```

### 10.2 Mobile-Specific

- Globe fills viewport (no side panel)
- Tap node → full-screen card overlay (slide up)
- Swipe down to dismiss
- Category filters: horizontal scroll strip
- Stats bar: compact (just city count + story count)
- Pinch-to-zoom enabled on globe

---

## 11. SEO & Meta

```html
<title>Muslim World — Live News from the Global Ummah</title>
<meta name="description" content="Interactive 3D globe showing real-time news from Muslim communities worldwide. Politics, humanitarian, culture, and more — every story has a place.">
<meta property="og:title" content="Muslim World — Live News Globe">
<meta property="og:description" content="Explore what's happening across the Muslim world. Interactive 3D globe with real-time news from 47+ cities.">
<meta property="og:image" content="/og-image.png">  <!-- Globe screenshot -->
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
```

---

## 12. Deployment

### 12.1 Build & Deploy

```bash
# Frontend (Vercel)
cd /var/www/muslim-world/client
npm run build
# Vercel auto-deploys from Git push

# API Server (bimasketch)
ssh bimasketch "cd /var/www/muslim-world/server && npm install && npm run build"
# PM2 process: muslim-world-api on port 3080
```

### 12.2 Nginx Config

```nginx
server {
    listen 80;
    server_name muslimworld.bimasketch.com;

    # API proxy
    location /api/ {
        proxy_pass http://127.0.0.1:3080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # Frontend (static)
    location / {
        root /var/www/muslim-world/client/dist;
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|svg|ico|woff2?)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

### 12.3 SSL

```bash
sudo certbot --nginx -d muslimworld.bimasketch.com
```

---

## 13. Future Features (Post-MVP)

| Feature | Priority | Description |
|---------|----------|-------------|
| Search | P1 | Full-text search across all stories |
| Bookmarks | P2 | Save stories to read later (localStorage) |
| Notifications | P2 | Push alerts for breaking news in watched cities |
| Arabic RTL | P2 | Full right-to-left layout toggle |
| Share cards | P2 | Generate OG image for any story |
| Historical view | P3 | Timeline slider to see past stories |
| AI summary | P3 | GPT-powered story summaries |
| User cities | P3 | Follow specific cities for personalized feed |
| Dark/light toggle | P3 | Theme switcher (default: dark) |
| Podcast mode | P3 | TTS read stories aloud |

---

## 14. Development Phases

### Phase 1: Foundation (Week 1)
- [ ] Project setup (React + Vite + Tailwind + Globe.gl)
- [ ] Dark earth texture + globe rendering
- [ ] City data (47 cities with coordinates)
- [ ] Basic node rendering on globe
- [ ] Auto-rotation + camera controls

### Phase 2: News Engine (Week 2)
- [ ] Server setup (Express + SQLite + Prisma)
- [ ] RSS feed registry (all sources from Section 3)
- [ ] RSS fetcher + parser
- [ ] City matching logic
- [ ] Category detection (keyword matching)
- [ ] API endpoints (cities, stories, categories, stats)

### Phase 3: UI (Week 3)
- [ ] Node hover tooltip
- [ ] Click → card panel
- [ ] Story card component
- [ ] Category filter bar
- [ ] Stats bar
- [ ] Mobile responsive

### Phase 4: Polish (Week 4)
- [ ] Node pulse animation
- [ ] Globe dimming when panel open
- [ ] Loading states
- [ ] Error handling
- [ ] SEO meta tags
- [ ] Deploy + SSL

---

*Last updated: 2026-07-25*
