# Divinary for Android

A Trusted Web Activity: the app opens https://divinary.app full screen, so web releases update it.

Build: GitHub Actions (`.github/workflows/android.yml`) builds an **unsigned** bundle and commits it to the `android-build` branch.

Still needed before Google Play:
- Sign the bundle with an upload key. This repo is public: never commit the key or its password.
- Publish `public/.well-known/assetlinks.json` with the Play App Signing and upload key fingerprints (without it the app shows a browser address bar).
