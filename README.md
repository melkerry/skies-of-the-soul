# Skies Of The Soul

Here is a ready-to-use, comprehensive prompt you can paste directly into an AI code generator or app builder (such as Claude, Cursor, Bolt, Lovable, or Gemini) to build the Weather-Based Mood Diary as a complete, sellable web app.
Copy-Paste App Builder Prompt
> Prompt:
> Build a complete, single-file, responsive web application called "SkyMood" — a Weather-Based Mood Diary designed with a cozy, kawaii pastel aesthetic and smooth micro-interactions.
> 1. Core Concept & Visual Ambiance:
> Instead of boring numbers or clinical sliders, users log their daily mood by picking an adorable illustrated weather state. Selecting a weather mood dynamically transitions the entire app's background gradient, animated sky particles, and ambient Web Audio soundscape.
> 2. The 6 Illustrated Weather Moods (Create custom inline SVG kawaii icons with cute faces and gentle idle animations for each):
>  * Sunny & Warm (Happy / Energized): Warm peach-to-butter-yellow gradient, floating golden sunbeams, cheerful warm ambient chime/birds synth tone.
>  * Breezy & Light (Calm / Refreshed): Soft mint-to-sky-blue gradient, drifting fluffy clouds and floating petals, gentle soft wind chime audio.
>  * Cozy Rain (Melancholic / Reflective): Muted lavender-to-slate-blue gradient, animated diagonal rain droplets, soothing brown-noise rainfall audio generated via Web Audio API.
>  * Starry Night (Peaceful / Sleepy): Deep twilight indigo-to-plum gradient, twinkling stars and a crescent moon, soft lo-fi music-box lullaby tone.
>  * Partly Cloudy (Neutral / Overwhelmed): Soft cream-to-periwinkle gradient, drifting clouds hiding a shy sun, subtle warm pad drone.
>  * Rainbow After Storm (Hopeful / Grateful): Pastel rainbow arch over soft pink-and-mint sky, sparkling star particles, uplifting bell arpeggio.
> 3. Key Features & Interactive UI:
>  * Soundscape Toggle: A cute floating pill button in the top corner (🔊 Ambience On/Off + volume slider) that synthesizes gentle, non-intrusive ambient sound effects matching the active weather using the browser's built-in Web Audio API (no external MP3 links required so it works offline).
>  * Daily Check-In Card:
>    * Displays today's formatted date and a friendly prompt: "What's the weather inside your mind today?"
>    * 6 clickable weather cards that bounce and glow when selected.
>    * Optional short journal note input ("Add a little sky note...") + quick-select cute activity/feeling tags (e.g., ☕ Cozy Drink, 🎵 Music, 🌿 Nature, 😴 Tired, ✨ Proud, 💭 Overthinking).
>    * "Save Today's Sky" button with a celebratory particle burst animation.
>  * Monthly Sky Calendar / Mood Grid:
>    * A visual calendar view where each logged day displays its mini kawaii weather icon and background tint.
>    * Clicking any past day opens a cute Polaroid-style memory card showing that day's weather, tags, and journal note, with an option to edit or delete.
>  * Sky Forecast Insights (Summary Strip):
>    * Shows current check-in streak, total skies logged, and "Most Frequent Sky" of the month.
>  * Data Persistence & Portability:
>    * Save all entries automatically in localStorage (pre-populate 4–5 sample entries from earlier in the current month on first visit so the calendar looks alive right away, with a "Clear Sample Data" option).
>    * Include an Export / Backup Journal (JSON) button so users can download their memories.
> 4. Design & Technical Constraints:
>  * Use clean, modern HTML5, CSS3 (with CSS custom properties for smooth theme transitions), and vanilla JavaScript in a single self-contained file.
>  * Use rounded typography (load Google Fonts Quicksand and Nunito), soft glassmorphism cards (backdrop-filter: blur), subtle drop shadows, and mobile-first responsive sizing that feels like a native mobile app.
> 
Optional Add-On Prompts (For Selling as a Digital Product)
If you want to turn this into a paid digital product or unlockable PWA later, follow up with one of these short prompts:
 * To add a Premium Unlock Gate: "Add a 'Pro Sky Pack' unlock modal where the first 4 weather moods are free, and 'Starry Night' + 'Rainbow After Storm' plus custom pastel themes unlock when the user enters a license access code."
 * To make it installable on phones (PWA): "Add an inline web app manifest and mobile app meta tags so users can click 'Add to Home Screen' on iOS and Android and use it like a standalone app."

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/949ddb3d-b1f6-4b88-8b9a-24d07d3a5c21).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
