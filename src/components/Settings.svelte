<script lang="ts">
  import { preferences } from '$lib/preferencesStore';
  import type { Preferences, TranslationInfo } from '$lib/types';

  interface Props {
    translationInfos: TranslationInfo[];
    isOpen?: boolean;
  }

  let { translationInfos, isOpen = $bindable(false) }: Props = $props();

  let prefs = $state($preferences);

  $effect(() => {
    prefs = $preferences;
  });

  function update<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    preferences.update((p: Preferences) => ({ ...p, [key]: value }));
  }

  function toggle() {
    isOpen = !isOpen;
  }
</script>

<div class="settings-container">
  <button class="cog-button" onclick={toggle} aria-label="Settings">
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="12" cy="12" r="3"></circle>
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path>
    </svg>
  </button>

  {#if isOpen}
    <div class="settings-overlay" onclick={toggle} onkeydown={(e) => e.key === 'Escape' && toggle()} role="presentation">
      <div class="settings-panel" onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.stopPropagation()} role="dialog">
        <div class="settings-header">
          <h3>Preferences</h3>
          <button class="close-btn" onclick={toggle}>×</button>
        </div>

      <div class="settings-body">
        <div class="setting-group">
          <h4>Appearance</h4>
          <label class="setting-item">
            <span>Dark Mode</span>
            <input
              type="checkbox"
              checked={prefs.darkMode}
              onchange={(e) => update('darkMode', e.currentTarget.checked)}
            />
          </label>
          <label class="setting-item">
            <span>Two Page View</span>
            <input
              type="checkbox"
              checked={prefs.twoPageView}
              onchange={(e) => update('twoPageView', e.currentTarget.checked)}
            />
          </label>
        </div>

        <div class="setting-group">
          <h4>Translation</h4>
          <label class="setting-item">
            <span>Show Translation</span>
            <input
              type="checkbox"
              checked={prefs.showTranslation}
              onchange={(e) => update('showTranslation', e.currentTarget.checked)}
            />
          </label>
          <label class="setting-item">
            <span>Show Only Translation</span>
            <input
              type="checkbox"
              checked={prefs.showOnlyTranslation}
              disabled={!prefs.showTranslation}
              onchange={(e) => update('showOnlyTranslation', e.currentTarget.checked)}
            />
          </label>
          {#if translationInfos.length > 0}
            <div class="setting-item select-item">
              <span>Translation</span>
              <select
                value={prefs.selectedTranslation}
                onchange={(e) => update('selectedTranslation', e.currentTarget.value)}
                disabled={!prefs.showTranslation}
              >
                {#each translationInfos as info}
                  <option value={info.collection}>{info.name} ({info.translator})</option>
                {/each}
              </select>
            </div>
          {/if}
        </div>

        <div class="setting-group">
          <h4>Text Size</h4>
          <div class="setting-item range-item">
            <span>Arabic Text</span>
            <input
              type="range"
              min="18"
              max="48"
              value={prefs.arabicTextSize}
              oninput={(e) => update('arabicTextSize', parseInt(e.currentTarget.value))}
            />
            <span class="range-value">{prefs.arabicTextSize}px</span>
          </div>
          <div class="setting-item range-item">
            <span>Translation Text</span>
            <input
              type="range"
              min="10"
              max="28"
              value={prefs.translationTextSize}
              oninput={(e) => update('translationTextSize', parseInt(e.currentTarget.value))}
            />
            <span class="range-value">{prefs.translationTextSize}px</span>
          </div>
        </div>

        <div class="setting-group">
          <h4>Word Lookup</h4>
          <label class="setting-item">
            <span>Enable Word Hover Lookup</span>
            <input
              type="checkbox"
              checked={prefs.enableWordLookup}
              onchange={(e) => update('enableWordLookup', e.currentTarget.checked)}
            />
          </label>
        </div>
      </div>
    </div>
    </div>
  {/if}
</div>

<style>
  .settings-container {
    position: static;
  }

  .cog-button {
    background: none;
    border: none;
    cursor: pointer;
    padding: 8px;
    border-radius: 50%;
    color: #8b6914;
    transition: background 0.2s, transform 0.3s;
  }

  .cog-button:hover {
    background: rgba(184, 134, 11, 0.1);
    transform: rotate(30deg);
  }

  .cog-button:focus {
    outline: none;
    box-shadow: none;
  }

  .settings-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 999;
  }

  .settings-panel {
    position: fixed;
    top: 60px;
    right: 24px;
    width: 300px;
    background: #fff;
    border: 1px solid #d4af37;
    border-radius: 8px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
    z-index: 1000;
    animation: slideIn 0.2s ease-out;
    font-family: var(--sans, sans-serif);
  }

  @keyframes slideIn {
    from {
      opacity: 0;
      transform: translateY(-8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .settings-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    border-bottom: 1px solid #eee;
  }

  .settings-header h3 {
    margin: 0;
    font-size: 16px;
    color: #333;
  }

  .close-btn {
    background: none;
    border: none;
    font-size: 20px;
    cursor: pointer;
    color: #888;
    padding: 0 4px;
  }

  .close-btn:hover {
    color: #333;
  }

  .settings-body {
    padding: 12px 16px 16px;
  }

  .setting-group {
    margin-bottom: 16px;
  }

  .setting-group h4 {
    margin: 0 0 8px;
    font-size: 12px;
    text-transform: uppercase;
    color: #888;
    letter-spacing: 0.5px;
  }

  .setting-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 0;
    font-size: 14px;
    color: #444;
  }

  .setting-item input[type="checkbox"] {
    accent-color: #b8860b;
  }

  .range-item {
    gap: 8px;
  }

  .range-item input[type="range"] {
    flex: 1;
    accent-color: #b8860b;
  }

  .range-value {
    min-width: 40px;
    text-align: right;
    font-size: 12px;
    color: #888;
  }

  .select-item {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .select-item span {
    flex-shrink: 0;
  }

  .select-item select {
    flex: 1;
    min-width: 100px;
    max-width: 180px;
    padding: 4px 8px;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-size: 13px;
    background: #fff;
    color: #333;
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: inherit;
  }

  .select-item select:focus {
    overflow: visible;
  }

  :global(.dark) .settings-panel {
    background: #2d2d2d;
    border-color: #555;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
  }

  :global(.dark) .settings-header {
    border-color: #444;
  }

  :global(.dark) .settings-header h3 {
    color: #f0f0f0;
  }

  :global(.dark) .close-btn {
    color: #888;
  }

  :global(.dark) .close-btn:hover {
    color: #fff;
  }

  :global(.dark) .setting-group h4 {
    color: #888;
  }

  :global(.dark) .setting-item {
    color: #ccc;
  }

  :global(.dark) .range-value {
    color: #888;
  }

  :global(.dark) .select-item select {
    background: #3d3d3d;
    border-color: #555;
    color: #f0f0f0;
  }
</style>
