# Quran Text

Simple JS App that display's Quran's Arabic text with translation text in conventional format.
The app would display a page, which would have box (with decorative borders) and lines.
Alternating lines, 1 for Arabic and 1 for translation.
There will be a cogwheel icon on top right that would have preferences for display, such as:
  - Light mode and Dark mode
  - Check box whether to show translation or not.
  - Option to show only translation text.
  - Text size for main (Arabic scripture) and text size for translation.
The app would take care of the number of pages, ability to flip pages, ability to show two pages like an open book when the screen is wide enough.
Page flipping should have a nice animation when swiping left to right.
How much text is displayed would be calculated based on area available on screen and text-size selected.
If translation text takes more space then app would try to fit it so that it is visible below it.
For every individual Arabic word, ability to hover it and display pop-up baloon to show the meaning of that individual word. This lookup would be a feature that would be enabled later by calling an API. This option would be disabled for now as the API end-point isn't available, however, this option should be available to enable in the preferences.

Use Vite+Svelte to make this app.

For sample text to make it work with this example, in the format arabic.csv and english.csv with two columns (ayat, text). Where ayah is the number of the verse and text has the text of that verse. it is provided in
