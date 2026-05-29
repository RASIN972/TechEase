## Cursor Cloud specific instructions

- This is an Expo React Native app intended for iOS/native usage. Do not debug or add Expo Web compatibility unless the user explicitly requests it.
- Standard npm/Expo commands live in `package.json`; use `npm run start -- --host localhost --port 8081` to start Metro for native testing.
- Cursor Cloud runs on Linux, so it cannot launch the iOS Simulator locally. For iOS UI or in-app purchase validation, use a real iPhone/Expo Go or a native development build; subscription flows require a native build and Apple/Google sandbox billing.
- Without `EXPO_PUBLIC_AI_API_KEY`, the Ask flow intentionally returns the app's built-in demo answer. That is sufficient for local smoke testing the core Ask and History flow.
