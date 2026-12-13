# FakeDeafen (Sunbird / Discord Phoenix)

A Sunbird plugin for **Desktop Discord Phoenix** (ported from [hyyven/Vencord-FakeDeafen](https://github.com/hyyven/Vencord-FakeDeafen)) that lets you appear deafened, muted, or with your camera off to others while still hearing and speaking locally.

## Features
- Intercepts outgoing Gateway opcode 4 (`VOICE_STATE_UPDATE`) frames via `phoenix.gateway.onSend(4, ...)`.
- Independent toggles for **Fake Deafen**, **Fake Mute**, and **Fake Camera Off**.
- Incognito hat + glasses toggle button in the bottom-left account bar (turns red with `X X` eyes when active).
- **`Ctrl+Shift+Q`** toggle keybind (optional) and `/fakedeafen` slash command.

## Installation
1. Open **Discord Phoenix** via **Sunbird**.
2. Go to **Settings → Sunbird → Install from URL** (or **Install from file**) and select `fake-deafen.js`.
3. Enable the plugin.
4. Click the incognito button next to Mute/Deafen (or press `Ctrl+Shift+Q` / run `/fakedeafen`), then join a VC—or if you're already in one, tap Mute/Unmute once so Phoenix sends the updated voice state.
