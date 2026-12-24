# Tagalog Prompter

Responsive, installable web teleprompter for phones, tablets, and laptops.

## Features
- Tagalog and English interface / speech-recognition language selection
- Demo reading mode
- Separate full-screen reading view
- Tap any word to jump to that point
- Voice-follow using the browser Web Speech API
- Adjustable text size and line spacing
- Local script saving and PWA offline app shell

## GitHub Pages deployment
Upload the contents of this folder to the **root** of the existing GitHub repository, replacing `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `service-worker.js`, and the three files in `icons/`. Keep the repository's Pages workflow. Commit the changes to the branch/folder currently used by GitHub Pages.

## Browser note
Voice recognition depends on browser/device support. Chrome on Android and desktop Chromium browsers are the recommended first tests. Tagalog recognition availability and accuracy may vary. The app can still display and manually scroll scripts where speech recognition is unavailable.

## Privacy
Scripts are stored in local browser storage on the current device. Browser speech recognition may process audio through the browser provider's speech service.
