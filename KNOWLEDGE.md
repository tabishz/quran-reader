# Quran Text App - Inner Workings

## Overview

A Svelte + Vite application that displays Quranic text with translations, featuring a book-like interface with page flipping, dark mode, and customizable display settings.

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
                        └─────────────────┘
```

### State Management

The app uses two types of state management:

1. **Svelte 5 Runes (`$state`)** - For reactive UI state in `App.svelte`
2. **Svelte Stores (writable)** - For shared global state

#### Runes State (`App.svelte`)
- `arabicData`, `transData` - Current verses being displayed
- `surahNameData`, `transInfoData` - Metadata for surahs and translations
- `pages` - Calculated page content
- `currentPage` - Current page index
- `isWideScreen` - Responsive breakpoint tracking
- `containerHeight`, `containerWidth` - Container dimensions
- `darkMode` - Theme state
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
  selectedTranslation: string    // Active translation collection
}
```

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
const [names, arabicResult, infos] = await Promise.all([
  fetchSurahNames(),           // 114 surahs (full list)
  fetchArabicVerses(1, 500),  // First 500 verses (paginated)
  fetchTranslationInfos(),      // Available translations
]);

// Then fetch translation verses for selected collection
const versesResult = await fetchTranslationVerses(transCollection, 1, 500);
```

#### Field Mapping
PocketBase returns different field names than the app's types:

| PocketBase Field | App Type     |
|-------------------|--------------|
| `ayah`            | `verse`      |
| `surah_num`       | `surah`      |
| `name_en`         | `name`       |
| `collection_name` | `collection` |
| `serial`          | (internal)   |

### Pagination System

#### Page Calculation (`pageCalculator.ts`)

The `calculatePages()` function dynamically chunks verses into pages based on:
- Container dimensions (`containerHeight`, `containerWidth`)
- Text sizes (`arabicTextSize`, `translationTextSize`)
- Display options (`showTranslation`, `showOnlyTranslation`)

Algorithm:
1. Calculate `usableHeight = containerHeight - padding * 2`
2. Iterate through Arabic verses sequentially
3. Estimate height for each verse + translation pair
4. When accumulated height exceeds usable height, start new page
5. **Each surah/chapter starts on a new page** (no inline transitions)
6. Return array of `PageContent` objects

#### Height Estimation

The `estimateTextHeight()` function estimates rendered text height:

```typescript
function estimateTextHeight(
  text: string,
  fontSize: number,
  contentWidth: number,
  lineHeightMultiplier: number
): number {
  const minCharWidth = fontSize * 0.4;
  const avgCharWidth = fontSize * 0.6;
  const effectiveWidth = Math.max(50, contentWidth);
  const charsPerLine = Math.max(1, Math.floor(effectiveWidth / avgCharWidth));
  const lines = Math.ceil(text.length / charsPerLine) || 1;
  const lineHeight = fontSize * lineHeightMultiplier;
  return lines * lineHeight;
}
```

The `estimateCombinedHeight()` function adds CSS overhead for each verse block:
- Arabic only: text height + 24px
- Translation only: text height + 32px
- Both (default): arabic height + translation height + 36px

**Note:** Height estimation is challenging for Arabic text because:
- Arabic characters have variable widths (alif is narrow, waw/mim are wide)
- RTL text with `justify-align` wraps differently than expected
- The 0.6 multiplier is an approximation

#### Content Height Calculation

The actual available height for verses is reduced by container overhead:

```typescript
const overhead = 60 + 55 + 40;  // header + footer + borders
const contentHeight = containerHeight - overhead;
```

### Layout System

#### Page Width
- **Narrow screen (<1200px)**: Single page, `containerWidth - 60px`
- **Wide screen (≥1200px)**: Two pages side-by-side, `(containerWidth - 30) / 2` each

#### CSS Structure

```css
.pages-wrapper {
  flex: 1;
  max-width: 700px;
  display: flex;
  flex-direction: column;  /* row when wide */
}

.pages-wrapper.wide {
  max-width: 100%;
  flex-direction: row;
  gap: 20px;
}

.page-slot {
  flex: 1;
  min-width: 0;
}
```

### Page Navigation

- **Swipe gestures**: Touch/mouse drag detection (50px threshold)
- **Navigation buttons**: Previous/Next with flip animation
- **Flip animation**: CSS 3D transform with perspective (0.3s duration)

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
│   ├── h1 (Arabic title)
│   └── Settings.svelte
│       └── Translation dropdown, toggles, sliders
├── BookContainer
│   ├── NavButton (prev)
│   ├── PagesWrapper
│   │   ├── PageDisplay (left)
│   │   └── PageDisplay (right, wide screens only)
│   └── NavButton (next)
└── PageIndicator
```

### Settings Component

Allows users to:
- Toggle dark mode
- Show/hide translation
- Show only translation
- Select translation collection
- Adjust Arabic text size (18-48px)
- Adjust translation text size (10-28px)
- Enable word hover lookup (placeholder for future API)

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
    recalculatePages();
  }
});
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
├── App.svelte                    # Main app component
├── main.ts                       # Entry point
├── lib/
│   ├── config.ts                 # PocketBase URL and collection names
│   ├── types.ts                  # TypeScript interfaces
│   ├── pocketbase.ts             # API functions (paginated)
│   ├── dataStore.ts              # Shared Svelte stores
│   ├── preferencesStore.ts       # Persisted preferences
│   ├── pageCalculator.ts         # Pagination logic
│   └── csvParser.ts              # Sample CSV parsing
└── components/
    ├── PageDisplay.svelte        # Single page with decorations
    ├── PageContent.svelte        # Verse content renderer
    ├── Settings.svelte           # Settings panel
    └── WordPopup.svelte          # Word hover popup (placeholder)
```

### PocketBase Collections

| Collection           | Purpose                    | Fields                           |
|----------------------|----------------------------|----------------------------------|
| `quran_arabic`       | Arabic text                | ayah, surah, text, serial        |
| `quran_translations` | Translation metadata       | name, translator, collection_name |
| `quran_surahs`       | Surah names               | surah_num, name_en, name_ar      |
| `quran_english_*`    | Translation verses data    | ayah, surah, text, serial        |

### Known Issues / Challenges

1. **Arabic Height Estimation**: The character width multiplier (0.6) is an approximation. Arabic characters vary in width, and the actual rendered width depends on the font and text shaping.

2. **Surah Transitions**: Currently, each surah starts on a new page. Inline transitions were attempted but caused overflow issues due to height miscalculation.

### Future Enhancements

- **Word lookup API**: Hover over Arabic words to see meanings (API endpoint pending)
- **Inline surah transitions**: Show chapter name inline when content spans across surahs on same page
- **Lazy loading**: Fetch verses on-demand as user navigates pages
- **Bookmarking**: Save current position
- **Search**: Find specific verses
- **Tajweed colors**: Visual highlighting of tajweed rules
- **DOM-based measurement**: Use `getBoundingClientRect()` for accurate height measurement instead of estimation
