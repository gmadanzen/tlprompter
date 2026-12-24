# SalitaSabay — Tagalog Voice-Follow Teleprompter

Isang mobile-first na teleprompter para sa Android Chrome. May editor, lokal na pag-save, aktuwal na Web Speech API integration, pagtutugma ng mga sunod-sunod na salita, awtomatikong scroll, manual controls, fullscreen, screen wake-lock (kung suportado), at PWA offline app shell.

## Mahalagang katapatan tungkol sa suporta

- **Hindi garantisado ang Filipino speech recognition.** Ang `fil-PH`, `tl-PH`, at `en-PH` ay mga language tag na sinusubukan ng app; ang aktuwal na availability ay nakadepende sa browser, Android build, speech service, at koneksiyon.
- Ang pagkakaroon ng `SpeechRecognition` API ay hindi patunay na tinatanggap ng recognition provider ang `fil-PH`.
- Ang Web Speech API sa Chrome ay maaaring gumamit ng remote recognition service. Maaaring kailanganin ang internet at maaaring maproseso ang audio ng provider ng browser. Walang audio o script na ipinapadala ng app sa sarili nitong server.
- Hindi kasama ang sariling camera/video recorder. Gamitin ang ibang device para mag-record, o subukan ang split-screen/ibang camera app kung suportado ng iyong Android. Hindi garantisado ang sabayang camera preview at teleprompter sa iisang device.
- Offline ang app shell at lokal na script storage kapag na-install/cached na; **hindi ibig sabihin nito na offline ang speech recognition**.

## Mga file

- `index.html` — interface
- `styles.css` — mobile-first dark UI
- `app.js` — microphone permission, Web Speech API, matching at scroll logic
- `manifest.webmanifest` — PWA manifest
- `service-worker.js` — offline app-shell cache
- `icons/` — PNG app icons

## Patakbuhin nang lokal

Kailangan ng secure context para sa microphone API. Ang `localhost` ay itinuturing na secure context sa karamihan ng browser.

1. I-extract ang ZIP.
2. Sa folder ng proyekto, magpatakbo ng local server:
   - Python: `python -m http.server 8000`
   - o Node: `npx http-server -p 8000`
3. Buksan ang `http://localhost:8000` sa Chrome.
4. Para sa Android phone sa parehong Wi-Fi, mas mainam gumamit ng HTTPS hosting; ang simpleng LAN HTTP address ay karaniwang hindi secure context.

## I-host sa HTTPS

I-upload ang buong laman ng folder sa static hosting na may HTTPS (hal. GitHub Pages, Netlify, Cloudflare Pages, o sariling HTTPS web server). Panatilihin ang folder structure at tiyaking `manifest.webmanifest`, `service-worker.js`, at `icons/` ay nasa parehong relative paths. Buksan ang deployed HTTPS URL.

## I-install sa Android

1. Buksan ang HTTPS site sa pinakabagong Chrome para sa Android.
2. Buksan ang menu na ⋮ at piliin ang **I-install ang app** o **Idagdag sa Home screen** kung available.
3. Buksan ang naka-install na SalitaSabay.
4. I-type/i-paste ang iskrip; awtomatiko itong iniimbak sa local storage ng browser. Pindutin ang **I-save** para tiyaking naka-save.

## Pahintulot sa mikropono

1. Pindutin ang **Simulan ang Voice Follow**. Doon lamang hihingi ng microphone permission ang app.
2. Piliin ang **Payagan**.
3. Kung na-deny: Chrome → Settings → Site settings → Microphone → piliin ang site at Payagan. Suriin din ang Android Settings → Apps → Chrome → Permissions → Microphone.
4. Ang app ay humihingi ng microphone permission gamit ang `getUserMedia`, saka pinatatakbo ang Web Speech recognition. Hindi ito nagre-record o nagtatago ng audio file.

## Gabay sa pagsubok ng Filipino voice recognition

1. Subukan muna ang `fil-PH`. Kung may error na `language-not-supported`, subukan ang `tl-PH`; pagkatapos ay `en-PH` kung angkop sa pananalita.
2. Basahin ang isang maikling talatang Tagalog nang normal. Tingnan kung may lumalabas sa “Huling nakilalang pananalita.”
3. Subukan ang mabagal/mabilis na pagbasa, mahabang paghinto, pag-uulit ng parirala, at paglaktaw ng ilang salita.
4. Tingnan kung sumusunod ang berdeng highlight at progress. Maaari ring gamitin ang manual scroll habang aktibo.
5. Ulitin sa aktuwal na Android device at sa mismong network/provider na gagamitin sa recording.

## Pagpapatupad at pagsusuri

Naipatupad sa code:
- Detection ng `SpeechRecognition` / `webkitSpeechRecognition`.
- Tahasang microphone permission request lamang kapag sinimulan.
- `continuous`, `interimResults`, Filipino language selection, error handling at restart pagkatapos ng `onend`.
- Token normalization, approximate word similarity (Levenshtein), multi-word sliding windows, forward search window at pag-iwas sa malalaking backward jump.
- Local storage, manual scrolling, font size, line spacing, mirror, fullscreen, countdown, wake lock at PWA service worker.

Hindi maaaring patunayan mula sa build environment na ito:
- Tunay na recognition sa partikular na Android phone/provider, Filipino language acceptance, microphone permission UI, network reconnect behavior at aktuwal na kalidad ng pagsubaybay.
- Performance sa mahabang real-world script, screen rotation at fullscreen behavior sa bawat device.
- PWA install prompt at offline caching sa deployed HTTPS origin.

Walang pekeng transcript o simulated voice detector. Kung hindi suportado ang browser API, ipapakita ng app ang error at hindi gagalaw ang script batay sa tunog lamang.

## Kilalang limitasyon at posibleng mas maaasahang alternatibo

Ang browser-native recognition ay provider-dependent. Para sa mas kontroladong Filipino STT, maaaring magdagdag ng backend na tumatanggap ng audio stream at gumagamit ng speech-to-text provider (hal. Google Cloud Speech-to-Text o ibang provider na may Filipino model). Kakailanganin nito ang internet, server-side API credentials, posibleng bayad kada minuto, malinaw na pahintulot sa pagproseso ng audio, at privacy policy. **Huwag ilagay ang secret API key sa `app.js` o anumang public frontend file.** Gumamit ng authenticated backend at short-lived tokens.

Ang matching ay heuristic: mas maaasahan ito sa magkakasunod na parirala kaysa sa iisang salita, ngunit maaaring maghintay kung sobrang iba ang pagkakasabi o kung mababa ang kalidad ng transcript. Hindi awtomatikong gumagalaw habang tahimik ang speaker; pinananatili nito ang huling posisyon.

## Privacy

Ang script ay nakaimbak sa `localStorage` ng browser/device. Walang analytics, account, o app-owned upload endpoint. Ang browser speech service ay maaaring magpadala ng audio sa remote provider ayon sa sariling patakaran nito. Huwag gumamit ng sensitibong script kung hindi ka komportable sa provider's audio-processing terms.
