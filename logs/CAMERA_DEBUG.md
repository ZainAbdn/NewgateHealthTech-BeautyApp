# Camera Debug — Diagnosis & Fix

_Generated 2026-06-28._

## Symptom
On the scan screen, no live camera feed appeared — just the dark viewport with the teal grid.

## Root cause
The scan screen had a **single flag** controlling two unrelated things:

```ts
const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK_SCAN === 'true';
const NEEDS_CAMERA = !USE_MOCK;   // ← the bug
```

`.env` had `EXPO_PUBLIC_USE_MOCK_SCAN=true` (it was set to `true` so the flow could be
tested on the simulator, which has no camera). Because `NEEDS_CAMERA = !USE_MOCK`,
mock mode **also disabled the camera entirely**:

- `<CameraView>` was never rendered (`{NEEDS_CAMERA && <CameraView/>}`).
- Camera permission was never requested.
- `takePictureAsync` was never called; the scan resolved with bundled mock JSON.

So with `USE_MOCK=true`, the camera could never appear — regardless of having a
valid API key.

## Fix
The two concerns are now **orthogonal flags** (see `app/scan.tsx`):

| Flag | Controls | Default |
|------|----------|---------|
| `EXPO_PUBLIC_USE_MOCK_SCAN` | Final **data source**: `false` = live Ivy AI API, `true` = bundled mock JSON. The live camera shows either way. | `false` |
| `EXPO_PUBLIC_SKIP_CAMERA` | **Camera hardware** bypass: `true` only for the iOS Simulator (no camera). | `false` |

The live camera now renders whenever `SKIP_CAMERA=false`, and a real frame is
captured at phase 3 independent of `USE_MOCK`. On a real device both flags are
`false` → live camera + real API.

## How to read the logs
`logs/metro-dev.log` captures Metro **and** on-device `console.log` output. Every
scan lifecycle event is tagged `[NG-SCAN]`. Filter with:

```bash
grep "NG-SCAN" logs/metro-dev.log
```

Expected healthy sequence on a real device:

```
[NG-SCAN] module loaded {"useMock":false,"skipCamera":false,"showCamera":true,"apiKeyPresent":true}
[NG-SCAN] permission state {"status":"undetermined",...}
[NG-SCAN] requesting camera permission
[NG-SCAN] permission state {"status":"granted","granted":true,...}
[NG-SCAN] onCameraReady fired — live preview active
[NG-SCAN] scan animation starting (cameraReady=true) {"attempt":0}
[NG-SCAN] phase 3 — analysis started {"useMock":false,"showCamera":true}
[NG-SCAN] capturing frame… {"hasRef":true}
[NG-SCAN] frame captured {"ok":true,"width":...,"height":...,"base64Chars":...}
[NG-SCAN] calling Ivy AI {"payloadMb":"...","apiKeyPresent":true}
[NG-SCAN] Ivy AI responded {"success":true,"hasData":true}
[NG-SCAN] navigating to /report
```

### Failure signatures to look for
- **No `onCameraReady`** then `cameraReady fallback fired` → camera didn't initialise
  (check `onMountError`, device permission). The scan still proceeds.
- **`onMountError`** → camera hardware/permission failed to start.
- **`frame captured {"ok":false}`** → `takePictureAsync` returned no base64.
- **`analysis ERROR {"code":429|500|...}`** → the Ivy AI endpoint rejected the
  request (quota / server / network). The capture itself worked.
