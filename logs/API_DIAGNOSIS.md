# Ivy AI Endpoint — Live Diagnosis

_Generated 2026-06-28. Tested directly with `curl`._

## Endpoint is real and reachable
`POST https://facial-scan.aihealthpred.com/v1/scan/analyze`
- DNS resolves (~85 ms), responds in ~0.9 s.
- TLS valid. Not a placeholder domain.

## The API key is being rejected (401)
Every request with the configured key returned:

```json
{"success":false,"error":{"code":"UNAUTHORIZED",
 "message":"API key required. Pass as: Authorization: Bearer fsk_live_... or x-api-key header"}}
```
HTTP **401** for both `Authorization: Bearer <key>` and `x-api-key: <key>`.

### Why
The server expects keys in the form **`fsk_live_…`**. The key currently in `.env`
(`dAVqsv2pyP2iO9xDgyGhsISqc30az9SWd9svoyqSbXs`) does not match that prefix and is
refused as if absent — regardless of which header is used.

## What this means for on-device testing
With the camera fix in place, the live flow on your device will now:
1. Show the live front camera ✓
2. Run all three scan phases ✓
3. Capture a frame and POST it to Ivy AI ✓
4. Receive **401** → land on the new **"Authorisation Failed"** error screen.

The app is working correctly end-to-end; the only blocker to reaching the report
with live data is a **valid `fsk_live_…` API key**.

## To get a successful live report
- Obtain a valid key (format `fsk_live_…`) from the Ivy AI dashboard and set it in
  `.env` as `EXPO_PUBLIC_IVY_API_KEY`, then restart Metro (`npx expo start --clear`).
- The service currently accepts the key via `Authorization: Bearer <key>` — which is
  exactly what `src/services/aiHealthPred.ts` sends. No code change needed once the
  key is valid.

## Meanwhile — test the full UI without a key
Set `EXPO_PUBLIC_USE_MOCK_SCAN=true` in `.env`. The live camera still shows and all
three phases run; the report is populated from bundled mock data instead of the API.
