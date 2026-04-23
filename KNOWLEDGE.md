# Quran Text App - Inner Workings

## Overview

A Svelte + Vite application that displays Quranic text with translations, featuring a book-like interface with page flipping, dark mode, customizable display settings, and surah navigation.

## Architecture

### Data Flow

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   PocketBase    │────▶│   App.svelte    │────▶│  PageCalculator │
│   (Backend)      │     │  (State Mgmt)   │     │  (Pagination)   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                               │
                               ▼
                        ┌─────────────────┐
                        │   Components    │
                        │ PageDisplay     │
                        │ PageContent     │
                        │ Settings        │
                        │ SurahMenu       │
                        │ PageSlider      │
                        └─────────────────┘
```

### State Management

The app uses two types of state management:

1. **Svelte 5 Runes (`$state`)** - For reactive UI state in `App.svelte`
2. **Svelte Stores (writable)** - For shared global state

#### Runes State (`App.svelte`)
- `arabicData`, `transData` - Current verses being displayed
- `surahNameData`, `transInfoData` - Metadata for surahs and translations
- `surahList` - Full list of 114 surahs with all name variations
- `pages` - Calculated page content
- `currentPage` - Current page index
- `currentSurah` - Currently viewed surah number (null for main view)
- `isWideScreen` - Responsive breakpoint tracking (depends on `twoPageView` preference)
- `containerHeight`, `containerWidth` - Container dimensions
- `darkMode` - Theme state
- `menuOpen`, `sliderOpen` - UI panel visibility
- `wasSwiped` - Prevents false header toggles on swipe
- `dataLoaded` - Flag to prevent re-fetching
- `currentPrefs` - Cached preferences for page calculation

#### Svelte Stores (`dataStore.ts`)
```typescript
arabicVerses      // All Arabic verses from PocketBase
translationVerses // All translation verses from PocketBase
surahNames        // List of 114 surah names
translationInfos  // Available translation collections
```

#### Preferences Store (`preferencesStore.ts`)
Persists user preferences to localStorage:
```typescript
{
  darkMode: boolean,
  showTranslation: boolean,
  showOnlyTranslation: boolean,
  arabicTextSize: number,      // 18-48px
  translationTextSize: number,  // 10-28px
  enableWordLookup: boolean,   // Word hover feature (disabled)
  twoPageView: boolean,        // Toggle for side-by-side pages on wide screens (Default: false)
  selectedTranslation: string    // Active translation collection
}
```

### Routing & Configuration

#### App Configuration (`config.ts`)
The application supports flexible routing via `AppConfig`:
```typescript
{
  useHash: boolean,      // true for /#/1/1, false for /1/1
  surahPrefix: string,   // e.g., 'surah' for /surah/1/1 or '' for /1/1
}
```

#### URL Handling
- **Parsing**: `parseUrl()` extracts surah and verse range from the current path or hash. It handles verse `0` correctly.
- **Updating**: `updateUrl()` pushes new states to the browser history based on the configured `useHash` and `surahPrefix` settings.
- **Events**: Listens to both `hashchange` and `popstate` to ensure navigation works correctly across different routing modes.

### Data Loading

#### Initialization Sequence

1. `onMount()` calls `initApp()`
2. `isPocketBaseAvailable()` pings the health endpoint
3. If available: `loadFromPocketBase()`
4. If unavailable: `loadSampleData()` (falls back to CSV files)
5. Uses `tick()` and `await` to ensure DOM is rendered before measuring container

```typescript
async function initApp() {
  const available = await isPocketBaseAvailable();
  if (available) {
    await loadFromPocketBase();
  } else {
    await loadSampleData();
  }

  await tick();  // Wait for DOM render

  // Now measure container and calculate pages
  checkSize();
}
```

#### PocketBase Loading (`loadFromPocketBase`)
```typescript
// Parallel fetches
const [names, surahs, arabicResult, infos] = await Promise.all([
  fetchSurahNames(),           // 114 surahs (short list for compatibility)
  fetchSurahs(),               // 114 surahs (full list with name_en, name_english, name_ar)
  fetchArabicVerses(1, 500),  // First 500 verses (paginated)
  fetchTranslationInfos(),      // Available translations
]);

// Then fetch translation verses for selected collection
const versesResult = await fetchTranslationVerses(transCollection, 1, 500);
```

#### Field Mapping
PocketBase returns different field names than the app's types:

| PocketBase Field | App Type     |
|------------------|--------------|
| `ayah`           | `verse`      |
| `surah_num`      | `surah`      |
| `name_en`        | `name`       |
| `name_english`   | (Surah type) |
| `name_ar`        | (Surah type) |
| `collection_name`| `collection` |
| `serial`         | (internal)   |

### Types

#### Surah Interface
```typescript
interface Surah {
  id: string;
  surah_num: number;
  name_en: string;      // Short English name (e.g., "Al-Fatihah")
  name_english: string; // Full English name (e.g., "The Opening")
  name_ar: string;      // Arabic name (e.g., "الفاتحة")
}
```

### PocketBase API Functions

#### Surah-specific functions
```typescript
fetchSurahs()                          // Get all 114 surahs with full names
fetchArabicVersesForSurah(surahNum)    // Get verses for specific surah
fetchTranslationVersesForSurah(collection, surahNum)  // Get translation for specific surah
```

### Pagination System

#### Page Calculation (`pageCalculator.ts`)

The `calculatePages()` function dynamically chunks verses into pages based on:
- Container dimensions (`containerHeight`, `containerWidth`)
- Text sizes (`arabicTextSize`, `translationTextSize`)
- Display options (`showTranslation`, `showOnlyTranslation`)
- Page header height

Algorithm:
1. Calculate `usableHeight = containerHeight - padding * 2 - pageHeaderHeight`
2. Calculate `contentWidth` accounting for all CSS box model overhead
3. Iterate through Arabic verses sequentially
4. Estimate height for each verse + translation pair
5. When accumulated height exceeds usable height, start new page
6. **Each surah/chapter starts on a new page** (no inline transitions)
7. Return array of `PageContent` objects

#### Height Estimation

The `estimateTextHeight()` function estimates rendered text height:

```typescript
function estimateTextHeight(
  text: string,
  fontSize: number,
  contentWidth: number,
  lineHeightMultiplier: number
): number {
  const avgCharWidth = fontSize * 0.85;
  const effectiveWidth = Math.max(100, contentWidth);
  const charsPerLine = Math.max(1, Math.floor(effectiveWidth / avgCharWidth));
  const lines = Math.ceil(text.length / charsPerLine) || 1;
  const lineHeight = fontSize * lineHeightMultiplier;
  return lines * lineHeight;
}
```

The `calculateContentWidth()` function accounts for all CSS overhead:
```typescript
function calculateContentWidth(containerWidth, padding, isMobile): number {
  const boxPadding = isMobile ? 0 : padding;
  const borderWidth = isMobile ? 2 : 3;
  const innerMargin = isMobile ? 0 : padding / 2;
  const innerPadding = isMobile ? padding : padding * 2;
  const innerBorder = 1;
  
  return containerWidth - (boxPadding * 2) - (borderWidth * 2) 
         - (innerMargin * 2) - (innerPadding * 2) - (innerBorder * 2);
}
```

### Layout System

#### Page Width & Aspect Ratio
- **Mobile (<600px)**: Single page, full width, no margins
- **Single Page View**: Enabled if screen is narrow or if `twoPageView` preference is `false`. Aspect ratio 3:4 (0.75), centered.
- **Two Page View**: Enabled only if `twoPageView` is `true` AND screen is wide enough to fit two 3:4 pages side-by-side.
- **Aspect ratio range**: 3:4 (0.75) to 1:2 (0.5)

#### Font System
- **Scripture**: Uses 'Amiri' for Arabic and 'Georgia' for translation.
- **UI/Preferences**: Uses a sans-serif stack (`var(--sans)`) for the settings menu and UI elements to improve readability.

#### Mobile Layout
- Full screen utilization with no horizontal margins
- Reduced padding: 5px outer, 6px inner padding, 2px inner margin
- Thinner border (2px vs 3px)
- No rounded corners or shadows
- `overflow: visible` to show decorative borders

#### CSS Structure

```css
.pages-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;  /* row when wide */
  justify-content: stretch; /* stretch in mobile for full height */
  overflow: hidden;
}

.pages-wrapper.wide {
  flex-direction: row;
  gap: 10px;
}

.pages-wrapper:not(.wide) {
  overflow: visible;
}

.page-box {
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  overflow: hidden;
}

.page-box.mobile {
  height: 100%;
  overflow: visible;
}

.arabic-container {
  direction: rtl;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: baseline;
  gap: 12px;
}
```

### Page Navigation

- **Swipe gestures**: Touch/mouse drag detection (50px threshold)
- **Text selection guard**: Swipes ignored when text is selected
- **Navigation buttons**: Previous/Next with flip animation
- **Flip animation**: CSS 3D transform with perspective (0.3s duration)
- **Surah navigation**: At last page of surah, "Next" loads next surah; at first page, "Prev" loads previous surah
- **Page slider**: Click page-indicator to open slider modal for direct page access

### Theme System

CSS custom properties with class-based switching:
```css
:root {
  --bg-color: #f5f0e8;
  --text-color: #1a1a1a;
  --header-bg: #fffef8;
  --border-color: #d4af37;
}

.dark {
  --bg-color: #1a1a1a;
  --text-color: #f0f0f0;
  --header-bg: #2d2d2d;
  --border-color: #6b5310;
}
```

### Component Hierarchy

```
App.svelte
├── Header
│   ├── Hamburger (opens SurahMenu)
│   ├── h1 (Arabic title)
│   └── Settings.svelte (Sans-serif UI)
├── SurahMenu (sidebar overlay)
│   ├── Back to Main button (when viewing surah)
│   └── Surah list (114 items)
├── BookContainer
│   ├── NavButton (prev)
│   ├── PagesWrapper
│   │   ├── PageDisplay (left)
│   │   └── PageDisplay (right, wide screens only)
│   └── NavButton (next)
├── PageIndicator (clickable, opens PageSlider)
└── PageSlider (bottom sheet modal)
    └── Slider track with draggable thumb
```

### SurahMenu Component

Features:
- Slides in from left side
- Lists all 114 surahs in format: `<num>. <name_en> (<name_ar>) - <name_english>`
- Active surah highlighted
- "Back to Main Page" button when viewing specific surah
- Clicking surah loads only that surah's content

### PageSlider Component

Features:
- Slides up from bottom (positioned where page-indicator is)
- Scroll/drag slider to select page
- Page bubble appears showing target page while dragging
- Click track or release thumb to navigate
- Keyboard support: arrow keys + Enter
- Escape or click outside to close

### PageContent Layout

Verse rendering structure:
```svelte
<div class="ayah-block">
  <div class="arabic-container">
    <span class="ayah-number-inline">﴿{verse}﴾</span>
    <span class="arabic-line">{text}</span>
  </div>
  <div class="translation-line">{translation}</div>
</div>
```

Features:
- ayah-number inline with Arabic text (not on separate line)
- Both Arabic and translation centered
- RTL direction for Arabic text
- `flex-shrink: 0` on ayah-number prevents wrapping issues

### Anti-Patterns to Avoid

#### Infinite Loop Prevention

Svelte 5 `$effect` can cause infinite loops when reading and writing state:

```typescript
// BAD - causes infinite loop
$effect(() => {
  const prefsVal = $preferences;      // reads store
  const _h = containerHeight;          // reads state
  recalculatePages();                   // writes pages -> re-triggers effect
});
```

**Solution**: Use store subscriptions with guards:

```typescript
// GOOD - explicit triggers with guards
preferences.subscribe(p => {
  currentPrefs = p;
  darkMode = p.darkMode;
  if (dataLoaded) {
    checkSize(); // Previously recalculatePages()
  }
});
```

#### Header Toggle on Swipe

The `toggleHeader` function checks for false triggers:

```typescript
function toggleHeader(e: MouseEvent) {
  if (wasSwiped) {          // Was a swipe gesture
    wasSwiped = false;
    return;
  }
  if (isTextSelected()) {   // User selected text
    return;
  }
  // Only toggle on simple click
  headerVisible = !headerVisible;
}
```

#### Initialization Order

The container dimensions must be measured AFTER:
1. Data is loaded
2. DOM is rendered (use `tick()`)
3. Container element exists

```typescript
async function initApp() {
  await loadData();
  await tick();  // Critical: wait for DOM
  checkSize();   // Now container has dimensions
}
```

### File Structure

```
src/
├── App.svelte                    # Main app component (handles Routing)
├── main.ts                       # Entry point
├── lib/
│   ├── config.ts                 # PocketBase URL and App Routing config
│   ├── types.ts                  # TypeScript interfaces
│   ├── pocketbase.ts             # API functions
│   ├── dataStore.ts              # Shared Svelte stores
│   ├── preferencesStore.ts       # Persisted preferences
│   ├── pageCalculator.ts         # Pagination logic
│   └── csvParser.ts              # Sample CSV parsing
└── components/
    ├── PageDisplay.svelte        # Single page with decorations
    ├── PageContent.svelte        # Verse content renderer
    ├── Settings.svelte           # Settings panel (Sans-serif UI)
    ├── SurahMenu.svelte          # Surah list sidebar
    ├── PageSlider.svelte         # Page navigation slider
    └── WordPopup.svelte          # Word hover popup
wrangler.jsonc                     # Cloudflare Pages deployment config
vite.config.ts                     # Vite config (base: '/')
```

### PocketBase Collections

| Collection           | Purpose                    | Fields                           |
|----------------------|----------------------------|----------------------------------|
| `quran_arabic`       | Arabic text                | ayah, surah, text, serial        |
| `quran_translations` | Translation metadata       | name, translator, collection_name|
| `quran_surahs`       | Surah names               | surah_num, name_en, name_english, name_ar |
| `quran_english_*`    | Translation verses data    | ayah, surah, text, serial        |
| `quran_words`        | Word meanings              | word, english_meaning            |

### Deployment (Cloudflare Pages)

The app is configured for Cloudflare Pages via `wrangler.jsonc`:
- **Directory**: `dist`
- **SPA Handling**: `not_found_handling: "single-page-application"` is set to support path-based routing.
- **Vite Base**: `base: '/'` in `vite.config.ts` ensures assets are resolved correctly from the root.

### Known Issues / Challenges

1. **Arabic Height Estimation**: The character width multiplier (0.85) is an approximation. Arabic characters vary in width, and the actual rendered width depends on the font and text shaping.

2. **CSS Box Model Overhead**: Multiple nested containers (page-border, inner-border) with borders, margins, and padding make accurate content dimension calculation complex.

3. **Swipe vs Text Selection**: Distinguishing between intentional swipes and text selection requires careful state tracking.

### Future Enhancements

- **Word lookup API**: Hover over Arabic words to see meanings (API endpoint pending)
- **Bookmarking**: Save current position and surah
- **Search**: Find specific verses
- **Tajweed colors**: Visual highlighting of tajweed rules
- **DOM-based measurement**: Use `getBoundingClientRect()` for accurate height measurement instead of estimation
- **Offline support**: Cache surahs for offline reading
