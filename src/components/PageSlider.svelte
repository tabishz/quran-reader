<script lang="ts">
  interface Props {
    isOpen: boolean;
    currentPage: number;
    totalPages: number;
    onSelectPage: (page: number) => void;
    onClose: () => void;
  }

  let { isOpen, currentPage, totalPages, onSelectPage, onClose }: Props = $props();

  let sliderRef = $state<HTMLDivElement | null>(null);
  let isDragging = $state(false);
  let previewPage = $state(currentPage);
  let sliderPosition = $state(0);

  $effect(() => {
    if (isOpen && sliderRef) {
      previewPage = currentPage;
      updateSliderPosition(currentPage);
    }
  });

  function updateSliderPosition(page: number) {
    if (!sliderRef || totalPages <= 1) return;
    const percentage = page / (totalPages - 1);
    sliderPosition = percentage * 100;
  }

  function getPageFromPosition(clientX: number): number {
    if (!sliderRef || totalPages <= 1) return 0;
    const rect = sliderRef.getBoundingClientRect();
    const percentage = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return Math.round(percentage * (totalPages - 1));
  }

  function handleMouseDown(e: MouseEvent) {
    isDragging = true;
    previewPage = getPageFromPosition(e.clientX);
    updateSliderPosition(previewPage);
  }

  function handleMouseMove(e: MouseEvent) {
    if (!isDragging) return;
    previewPage = getPageFromPosition(e.clientX);
    updateSliderPosition(previewPage);
  }

  function handleMouseUp() {
    if (!isDragging) return;
    isDragging = false;
    onSelectPage(previewPage);
    onClose();
  }

  function handleTouchStart(e: TouchEvent) {
    isDragging = true;
    previewPage = getPageFromPosition(e.touches[0].clientX);
    updateSliderPosition(previewPage);
  }

  function handleTouchMove(e: TouchEvent) {
    if (!isDragging) return;
    previewPage = getPageFromPosition(e.touches[0].clientX);
    updateSliderPosition(previewPage);
  }

  function handleTouchEnd() {
    if (!isDragging) return;
    isDragging = false;
    onSelectPage(previewPage);
    onClose();
  }

  function handleTrackClick(e: MouseEvent) {
    previewPage = getPageFromPosition(e.clientX);
    updateSliderPosition(previewPage);
    onSelectPage(previewPage);
    onClose();
  }

  function handleOverlayClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowRight') {
      previewPage = Math.min(totalPages - 1, previewPage + 1);
      updateSliderPosition(previewPage);
    } else if (e.key === 'ArrowLeft') {
      previewPage = Math.max(0, previewPage - 1);
      updateSliderPosition(previewPage);
    } else if (e.key === 'Enter') {
      onSelectPage(previewPage);
      onClose();
    }
  }
</script>

{#if isOpen}
  <div 
    class="slider-overlay" 
    onclick={handleOverlayClick} 
    onkeydown={handleKeyDown}
    role="dialog"
    aria-label="Page slider"
    tabindex="-1"
  >
    <div class="slider-container">
      <div class="slider-header">
        <span class="current-page">Page {previewPage + 1}</span>
        <span class="total-pages">of {totalPages}</span>
      </div>

      <div 
        class="slider-track"
        bind:this={sliderRef}
        onmousedown={handleMouseDown}
        onmousemove={handleMouseMove}
        onmouseup={handleMouseUp}
        onmouseleave={handleMouseUp}
        ontouchstart={handleTouchStart}
        ontouchmove={handleTouchMove}
        ontouchend={handleTouchEnd}
        onclick={handleTrackClick}
        role="slider"
        aria-valuenow={previewPage + 1}
        aria-valuemin={1}
        aria-valuemax={totalPages}
        tabindex="0"
      >
        <div class="slider-fill" style="width: {sliderPosition}%"></div>
        <div class="slider-thumb" style="left: {sliderPosition}%"></div>
      </div>

      <div class="slider-labels">
        <span>1</span>
        <span>{Math.floor(totalPages / 2)}</span>
        <span>{totalPages}</span>
      </div>

      {#if isDragging}
        <div class="page-bubble" style="left: {sliderPosition}%">
          {previewPage + 1}
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .slider-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.4);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: fadeIn 0.15s ease;
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  .slider-container {
    background: var(--header-bg);
    border-radius: 16px;
    padding: 24px 32px;
    min-width: 300px;
    max-width: 90vw;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    position: relative;
    animation: slideUp 0.2s ease;
  }

  @keyframes slideUp {
    from { 
      opacity: 0;
      transform: translateY(20px);
    }
    to { 
      opacity: 1;
      transform: translateY(0);
    }
  }

  .slider-header {
    text-align: center;
    margin-bottom: 20px;
  }

  .current-page {
    font-size: 28px;
    font-weight: 600;
    color: var(--text-color);
    font-family: 'Georgia', serif;
  }

  .total-pages {
    font-size: 16px;
    color: #888;
    margin-left: 8px;
  }

  .slider-track {
    height: 8px;
    background: rgba(0, 0, 0, 0.1);
    border-radius: 4px;
    position: relative;
    cursor: pointer;
    margin: 16px 0;
  }

  .slider-fill {
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    background: #b8860b;
    border-radius: 4px;
    pointer-events: none;
  }

  .slider-thumb {
    position: absolute;
    top: 50%;
    width: 24px;
    height: 24px;
    background: #b8860b;
    border: 3px solid var(--header-bg);
    border-radius: 50%;
    transform: translate(-50%, -50%);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
    pointer-events: none;
    transition: transform 0.1s;
  }

  .slider-track:active .slider-thumb {
    transform: translate(-50%, -50%) scale(1.1);
  }

  .slider-labels {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: #888;
    padding: 0 4px;
  }

  .page-bubble {
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    background: #b8860b;
    color: #fff;
    padding: 8px 16px;
    border-radius: 8px;
    font-size: 18px;
    font-weight: 600;
    margin-bottom: 12px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    animation: popIn 0.15s ease;
  }

  .page-bubble::after {
    content: '';
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    border: 8px solid transparent;
    border-top-color: #b8860b;
  }

  @keyframes popIn {
    from {
      opacity: 0;
      transform: translateX(-50%) scale(0.8);
    }
    to {
      opacity: 1;
      transform: translateX(-50%) scale(1);
    }
  }

  :global(.dark) .slider-track {
    background: rgba(255, 255, 255, 0.1);
  }

  :global(.dark) .slider-thumb {
    border-color: var(--header-bg);
  }
</style>
