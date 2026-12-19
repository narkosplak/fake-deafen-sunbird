# FakeDeafen (Sunbird / Discord Phoenix — Desktop + Mobile)

A Sunbird plugin for **Discord Phoenix** (ported from [hyyven/Vencord-FakeDeafen](https://github.com/hyyven/Vencord-FakeDeafen)) that lets you appear deafened, muted, or with your camera off to others while still hearing and speaking locally.

## Features
- Intercepts outgoing Gateway opcode 4 (`VOICE_STATE_UPDATE`) frames via `phoenix.gateway.onSend(4, ...)`.
- Independent toggles for **Fake Deafen**, **Fake Mute**, and **Fake Camera Off**.
- **Desktop:** Incognito hat + glasses button in the bottom-left account bar (turns red with `X X` eyes when active), **`Ctrl+Shift+Q`** toggle keybind, and instant 1-click voice state refresh mid-call.
- **Mobile (Android & iOS):** Chat header toggle button (`res://ic_mana_chat_eye` / `res://ic_mana_emoji_face_with_crossed_out_eyes`), `/fakedeafen` slash command, and Settings toggle button.

## Installation (Desktop — works right now)
1. Open **Discord Phoenix** via **Sunbird**.
2. Go to **Settings → Sunbird → Install from URL** (or **Install from file**) and select `fake-deafen.js`.
3. Enable the plugin and click the incognito button next to Mute/Deafen (or press `Ctrl+Shift+Q` / run `/fakedeafen`).

## Enabling on Mobile (Android & iOS)
Sunbird's shared runtime (`crates/runtime/src/gateway.rs`) already implements `phoenix.gateway.onSend`, and both Android (`jni.rs`) and iOS (`ios.rs`) already funnel `WebSocket.sendText` through `crates/runtime-mobile/src/bridge/mod.rs::host_call`—it just isn't wired up on mobile yet.

Included in this repo is [`sunbird-mobile-gateway-send.patch`](sunbird-mobile-gateway-send.patch), a small patch against [`sunbird-tools/sunbird`](https://github.com/sunbird-tools/sunbird) that hooks `WebSocket.sendText` into `phoenix_runtime::gateway::observe_send` for **both Android and iOS**:

```sh
git clone https://github.com/sunbird-tools/sunbird.git
cd sunbird
git apply path/to/sunbird-mobile-gateway-send.patch
```

Once applied (either via a PR to `sunbird-tools/sunbird` or by building your fork with Sunbird's GitHub Actions workflows for Android/iOS), the exact same `fake-deafen.js` works on both Android and iOS:
1. Install `fake-deafen.js` in **Settings → Sunbird**.
2. Tap the header eye button (or run `/fakedeafen`) and join a VC (or tap Mute/Unmute once if already in a VC).
