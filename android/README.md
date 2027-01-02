# Grant App CGPA for Android

A small Java app around the website's own code. Every screen, lesson, question bank and 3D model is inside the APK, so the first start needs no network. No Android libraries beyond the phone's own; the whole app is about 8 MB.

| File | Job |
|---|---|
| `src/.../Server.java` | Answers the page's requests from the files in the app. Same rules as `src/service-worker.ts`: change the two together |
| `src/.../Main.java` | The window, back button, links out, share sheet, saving files, the message when nothing starts, the offer of a newer version |
| `src/.../Bell.java` | Deadline reminders with the app closed |
| `src/.../Files.java` | Hands a result file to WhatsApp |
| `js/native.js` | Gives the page the browser features an Android web view lacks |
| `build.mjs`, `test/run.py` | Build; walk the finished APK as a new student with no network |

## Build

Ubuntu, Node 20+, JDK 17+:

    sudo apt-get install aapt dalvik-exchange apksigner zipalign libandroid-23-java
    npm ci
    export VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=...        # the public values, as on Vercel
    export CGPA_KEYSTORE=/path/grant-app-cgpa.jks CGPA_KEYSTORE_PASS=...
    node android/build.mjs
    python3 android/test/run.py android/out/Grant-App-CGPA-<version>.apk

**The key is not in this repository and must never be: the repository is public.** The founder holds it. An app signed with another key does not install over this one, and uninstalling loses the student's results.

## Release

1. Raise both numbers in `version.json`.
2. Build, test, and put the APK at an https address.
3. Put the new numbers, address and size in `static/android/latest.json` and merge. Installed apps then offer it: Download or Not now.

New questions and lessons reach installed apps only through a new version. Deadlines refresh by themselves, and control-centre messages show as on the website.

## When sign-in is unfrozen

The app never asks the server before opening a student screen; it opens as `offline: true` with no session. When `AUTH_FROZEN` becomes false, `Server.data()` must ask the server first for these screens too, and a new version must go out. Results sent by the older version are then refused (401) and wait on the phone.

## Not covered

- `Main`, `Bell` and `Files` have been compiled, not run on a phone.
- Google Play needs an app bundle (.aab) and its current target version; this build makes an APK for direct install (Android 7 and later, target 34).
