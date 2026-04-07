<script lang="ts">
  interface Props {
    word: string;
    meaning: string;
    x: number;
    y: number;
  }

  let { word, meaning, x, y }: Props = $props();
</script>

<div class="word-popup" style="left: {x}px; top: {y}px;">
  <div class="word">{word}</div>
  <div class="meaning">{meaning}</div>
</div>

<style>
  .word-popup {
    position: fixed;
    background: #fff;
    border: 1px solid #ccc;
    border-radius: 6px;
    padding: 8px 12px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 1000;
    pointer-events: none;
    max-width: 200px;
    transform: translate(-50%, -100%);
  }

  .word {
    font-family: 'Amiri', 'Traditional Arabic', serif;
    font-size: 18px;
    direction: rtl;
    color: #1a1a1a;
    margin-bottom: 4px;
    text-align: center;
  }

  .meaning {
    font-size: 13px;
    color: #555;
    text-align: center;
    border-top: 1px solid #eee;
    padding-top: 4px;
  }

  :global(.dark) .word-popup {
    background: #2d2d2d;
    border-color: #444;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  }

  :global(.dark) .word {
    color: #f0f0f0;
  }

  :global(.dark) .meaning {
    color: #aaa;
    border-color: #444;
  }
</style>
