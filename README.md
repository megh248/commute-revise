# Commute Revise

A phone-first daily learning log for interview prep, built to revise on the commute.

- **LeetCode:** each problem shows the code I submitted, the algorithm in plain words, time and space complexity, the mistakes I made, and likely interview follow-up questions.
- **System design, Frontend and Backend:** a topic with a 2–4 minute read and follow-up questions.
- **Revision schedule:** tap *Revised* and an entry comes back after 1, 3, 7, 21, then 60 days; *Again tomorrow* resets it.
- **Listen:** reads an entry aloud (everything except the code), for when you can't look at the screen.
- **Offline:** a service worker caches the app and the latest entries.
- **Install:** open it on your phone and use *Add to Home Screen*.

Entries live in [`entries.json`](entries.json), written automatically after each study session. Revision dates stay on the device.

No build step: plain HTML, CSS and JavaScript.
