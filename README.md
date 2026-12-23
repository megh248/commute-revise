# Commute Revise

A phone-first flashcard app for daily interview prep, built to revise on the commute.

- **Today:** the cards due today, one at a time. Tap to flip, then rate *Again*, *Hard* or *Easy*.
- **Spaced repetition:** cards come back after 1, 3, 7, 21, then 60 days; *Again* brings a card back before the session ends.
- **Listen mode:** reads the question aloud, pauses 4 seconds, then reads the answer.
- **Offline:** a service worker caches the app and the last cards, so tunnels don't matter.
- **Install:** open it on your phone and use *Add to Home Screen*.

Cards live in [`cards.json`](cards.json), written automatically after each study session. Ratings are kept on the device.

No build step: plain HTML, CSS and JavaScript.
