<script lang="ts">
  import type { Surah } from '$lib/types';

  interface Props {
    isOpen: boolean;
    surahs: Surah[];
    currentSurah: number | null;
    onSelectSurah: (surahNum: number) => void;
    onClose: () => void;
    onBackToMain: () => void;
  }

  let { isOpen, surahs, currentSurah, onSelectSurah, onClose, onBackToMain }: Props = $props();

  function handleOverlayClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }

  function handleSelectSurah(surahNum: number) {
    onSelectSurah(surahNum);
    onClose();
  }
</script>

{#if isOpen}
  <div class="menu-overlay" onclick={handleOverlayClick} onkeydown={(e) => e.key === 'Escape' && onClose()} tabindex="-1">
    <nav class="menu-panel">
      <div class="menu-header">
        <h2>السور</h2>
        <button class="close-btn" onclick={onClose} aria-label="Close menu">
          ✕
        </button>
      </div>

      <div class="menu-content">
        {#if currentSurah !== null}
          <button class="back-btn" onclick={onBackToMain}>
            ← Back to Main Page
          </button>
        {/if}

        <div class="surah-list">
          {#each surahs as surah (surah.surah_num)}
            <button
              class="surah-item"
              class:active={currentSurah === surah.surah_num}
              onclick={() => handleSelectSurah(surah.surah_num)}
            >
              <span class="surah-num">{surah.surah_num}.</span>
              <span class="surah-names">
                <span class="surah-name-en">{surah.name_en}</span>
                <span class="surah-name-ar">({surah.name_ar})</span>
                <span class="surah-name-english">- {surah.name_english}</span>
              </span>
            </button>
          {/each}
        </div>
      </div>
    </nav>
  </div>
{/if}

<style>
  .menu-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 1000;
    animation: fadeIn 0.2s ease;
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  .menu-panel {
    position: absolute;
    top: 0;
    left: 0;
    width: 320px;
    max-width: 85vw;
    height: 100%;
    background: var(--header-bg);
    box-shadow: 4px 0 16px rgba(0, 0, 0, 0.2);
    display: flex;
    flex-direction: column;
    animation: slideIn 0.3s ease;
    overflow: hidden;
  }

  @keyframes slideIn {
    from { transform: translateX(-100%); }
    to { transform: translateX(0); }
  }

  .menu-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 20px;
    border-bottom: 2px solid var(--border-color);
    flex-shrink: 0;
  }

  .menu-header h2 {
    margin: 0;
    font-family: 'Amiri', serif;
    font-size: 24px;
    color: #8b6914;
  }

  .close-btn {
    background: none;
    border: none;
    font-size: 20px;
    color: #888;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 4px;
    transition: all 0.2s;
  }

  .close-btn:hover {
    background: rgba(0, 0, 0, 0.1);
    color: #333;
  }

  .menu-content {
    flex: 1;
    overflow-y: auto;
    padding: 12px 0;
  }

  .back-btn {
    width: calc(100% - 24px);
    margin: 0 12px 12px;
    padding: 12px 16px;
    background: var(--border-color);
    color: #fff;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    cursor: pointer;
    text-align: left;
    transition: all 0.2s;
  }

  .back-btn:hover {
    background: #8b6914;
  }

  .surah-list {
    display: flex;
    flex-direction: column;
  }

  .surah-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 20px;
    background: none;
    border: none;
    border-bottom: 1px solid rgba(0, 0, 0, 0.05);
    cursor: pointer;
    text-align: left;
    transition: all 0.15s;
    width: 100%;
  }

  .surah-item:hover {
    background: rgba(0, 0, 0, 0.05);
  }

  .surah-item.active {
    background: rgba(139, 105, 20, 0.15);
    border-left: 3px solid #8b6914;
  }

  .surah-num {
    font-size: 14px;
    font-weight: 600;
    color: #8b6914;
    min-width: 32px;
  }

  .surah-names {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px;
    font-size: 14px;
  }

  .surah-name-en {
    font-weight: 500;
    color: var(--text-color);
  }

  .surah-name-ar {
    color: #8b6914;
    font-family: 'Amiri', serif;
  }

  .surah-name-english {
    color: #888;
    font-size: 12px;
  }

  :global(.dark) .menu-panel {
    background: var(--header-bg);
  }

  :global(.dark) .close-btn:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #f0f0f0;
  }

  :global(.dark) .surah-item:hover {
    background: rgba(255, 255, 255, 0.05);
  }

  :global(.dark) .surah-item.active {
    background: rgba(212, 175, 55, 0.2);
  }

  :global(.dark) .surah-num {
    color: #d4af37;
  }

  :global(.dark) .surah-name-en {
    color: #f0f0f0;
  }

  :global(.dark) .surah-name-ar {
    color: #d4af37;
  }
</style>
