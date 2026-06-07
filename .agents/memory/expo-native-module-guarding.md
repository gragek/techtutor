---
name: Expo Go native module guarding
description: How to use native-only Expo modules without crashing the app when running in Expo Go.
---

# Expo Go native module guarding

Native-only modules that aren't bundled into the Expo Go runtime (they need a
custom dev/production build) throw **"Cannot find native module 'X'"** at *import
time*, which crashes the entire app on launch. `expo-speech-recognition` is one
such module.

**Rule:** Do not statically `import` a native-only module that may run under Expo
Go. Load it defensively and degrade:

```ts
let Mod: typeof import("the-module") | null = null;
try {
  Mod = require("the-module");
} catch {
  Mod = null;
}
export const isAvailable = Mod != null;
```

Then pick the hook/impl at module level (`export const useX = isAvailable ? real : stub`)
so React hook order stays stable, and have callers hide the feature's UI when
`available` is false.

**Why:** A static import is evaluated before any try/catch in the component can
run, so the crash happens at bundle-eval time. `require` inside try/catch defers
and catches the native-module-missing throw. The Replit Expo preview runs as
**Expo web**, where many of these modules *do* have a browser implementation
(e.g. expo-speech-recognition uses the Web Speech API), so the feature appears to
work in preview but crashes only on a physical device in Expo Go — test that path
mentally, not just the preview.

**How to apply:** When adding any Expo library, check it against the Expo Go
compatible list (see the `expo` skill). If it's native-only, guard it as above
rather than importing it directly.
