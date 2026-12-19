# Sound report: why the recorded sounds were missing in the iPhone app (builds 6 to 9)

## What you heard
In the TestFlight app, the game played its original built-in sounds (the ones made in code before the
recordings were bought), not the recordings you downloaded and chose. The web version played the
recordings correctly.

## Why
- The game loads each recording (wing beat, laurel, thunder, rain, choir and the rest, 14 files) with a
  web request, then decodes it. If a recording can't be loaded, the game deliberately falls back to its
  built-in sound for that event, so the game is never silent. That fallback is what you were hearing.
- On the web, the files come from GitHub Pages, which answers every request with a normal "200 OK".
- In the iPhone app, the files come from inside the app itself, served by Capacitor (the wrapper that
  turns the web game into an iPhone app). Its file server answers **sound and video files** differently
  from all other files: it sends the file without an HTTP status code. You can see this in Capacitor's
  `WebViewAssetHandler.swift`, which sends a plain `URLResponse` for media extensions such as mp3.
- Without a status, the iPhone's web engine reports the request as status 0, "not OK", even though the
  whole file arrived. Apple's developer forums record the same behaviour for local files (status 0 on a
  successful fetch).
- The game's loader checked "is the answer OK?", saw "not OK, status 0", and threw every recording
  away. So all 14 recordings failed and every sound used the fallback.
- The images, fonts and scripts were unaffected because Capacitor answers those with a normal status.
  Only sound files take the special path.
- The build 8 change (retry up to 4 times) couldn't help: each retry was rejected the same way.

## The fix (version v66, commit 44c6af6)
In `js/audio.js`, a new `readFile` step loads each recording:
1. A status-0 answer that actually contains the file now counts as success. A real error (such as
   "404 not found") still counts as a failure.
2. If the web request is refused outright, the game tries a second method (XMLHttpRequest), which can
   read files inside the app.
3. If both fail, the reason is still recorded on the hidden check screen, and the built-in sound is
   still used.

Nothing else changed. The recordings, their volumes and the game code that plays them are as before.

## How it was checked
- I ran both the old and new versions of the release build in a browser three ways: normal web
  behaviour; with sound files answered the way the iPhone app answers them (status 0, file present);
  and with sound requests refused.

  | Version | Normal (web) | iPhone app answer (status 0) | Request refused |
  |---|---|---|---|
  | Old (builds 6 to 9) | 14/14 loaded | **0/14** ("HTTP 0" for every file) | **0/14** |
  | New (build 10) | 14/14 loaded | **14/14** | **14/14** |

  The old version reproduces exactly what you heard. The new version loads every recording in all three cases.
- The game's automatic tests: 81 passed, 0 failed.
- **Not yet checked on a real iPhone.** There's no Mac or iPhone here, so the final check is you
  playing build 10. If any sound still seems wrong, tap the title five times on the home screen and send
  a screenshot of the check screen. It shows how many recordings loaded (it should say 14/14) and why
  any failed.

## Not part of this fix
- Pantheon scores not arriving is a separate problem. Those requests go to the internet score server,
  which does send normal status codes, so this cause doesn't apply. It still needs the check-screen
  screenshot after a scored Daily Flight.
- Silent mode: the game is still set to go quiet when the phone is on Silent, as before.

## Build
Build 10 was started from commit 44c6af6, with adverts off, as approved.
