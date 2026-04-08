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
  selectedTranslation: string  // Active translation collection
}
```

### Data Loading

#### Initialization Sequence

1. `onMount()` calls `initApp()`
2. `isPocketBaseAvailable()` pings the health endpoint
3. If available: `loadFromPocketBase()`
4. If unavailable: `loadSampleData()` (falls back to CSV files)

#### PocketBase Loading (`loadFromPocketBase`)
```typescript
// Parallel fetches
const [names, arabicResult, infos] = await Promise.all([
  fetchSurahNames(),           // 114 surahs (full list)
  fetchArabicVerses(1, 500),  // First 500 verses (paginated)
  fetchTranslationInfos(),    // Available translations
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
1. Iterate through Arabic verses sequentially
2. Estimate height for each verse + translation pair
3. When accumulated height exceeds container height, start new page
4. Return array of `PageContent` objects

#### Height Estimation
```typescript
// For Arabic text (RTL, different character width)
const charWidth = fontSize * 0.6;
const charsPerLine = containerWidth / charWidth;
const lines = Math.ceil(text.length / charsPerLine);
const height = lines * fontSize * lineHeightMultiplier;
```

### Responsive Behavior

- **Wide screen (≥1200px)**: Shows two pages side-by-side (book view)
- **Narrow screen (<1200px)**: Shows single page

### Page Navigation

- **Swipe gestures**: Touch/mouse drag detection (50px threshold)
- **Navigation buttons**: Previous/Next with flip animation
- **Flip animation**: CSS 3D transform with perspective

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
│   │   └── PageDisplay (right, wide screens)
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

The original implementation had a Svelte 5 `$effect` that tracked multiple state variables:
```typescript
// BAD - causes infinite loop
$effect(() => {
  const prefsVal = $preferences;      // reads store
  const _h = containerHeight;          // reads state
  const _w = containerWidth;           // reads state
  recalculatePages();                   // writes pages
});
```

**Solution**: Direct function calls with guards:
```typescript
// GOOD - explicit triggers
preferences.subscribe(p => {
  if (dataLoaded) recalculatePages();
});

function checkSize() {
  if (dataLoaded) recalculatePages();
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
│   ├── pocketbase.ts             # API functions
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

| Collection        | Purpose                    | Fields                        |
|-------------------|----------------------------|-------------------------------|
| `quran_arabic`    | Arabic text                | ayah, surah, text, serial     |
| `quran_translations` | Translation metadata     | name, translator, collection_name |
| `quran_surahs`    | Surah names                | surah_num, name_en, name_ar  |
| `quran_english_*` | Individual translation data | ayah, surah, text, serial    |

### Future Enhancements

- **Word lookup API**: Hover over Arabic words to see meanings (API endpoint pending)
- **Lazy loading**: Fetch verses on-demand as user navigates pages
- **Bookmarking**: Save current position
- **Search**: Find specific verses
- **Tajweed colors**: Visual highlighting of tajweed rules
