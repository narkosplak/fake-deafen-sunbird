// @description Appear deafened, muted, or with camera off to others while still hearing and speaking
// @version 1.2.0
// @author FakeDeafen (Sunbird Port)
// @platform desktop
// @permissions gateway discord hooks

"use strict";

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

// Exact incognito hat + glasses icon from hyyven/Vencord-FakeDeafen
const ICON_OFF_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
  '<rect x="6" y="8" width="20" height="4" rx="2" fill="currentColor"/>' +
  '<rect x="11" y="3" width="10" height="8" rx="3" fill="currentColor"/>' +
  '<circle cx="10" cy="21" r="4" stroke="currentColor" stroke-width="2" fill="none"/>' +
  '<circle cx="22" cy="21" r="4" stroke="currentColor" stroke-width="2" fill="none"/>' +
  '<path d="M14 21c1 1 3 1 4 0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
  "</svg>";

const ICON_ON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
  '<rect x="6" y="8" width="20" height="4" rx="2" fill="currentColor"/>' +
  '<rect x="11" y="3" width="10" height="8" rx="3" fill="currentColor"/>' +
  '<line x1="7" y1="18" x2="13" y2="24" stroke="currentColor" stroke-width="2"/>' +
  '<line x1="13" y1="18" x2="7" y2="24" stroke="currentColor" stroke-width="2"/>' +
  '<line x1="19" y1="18" x2="25" y2="24" stroke="currentColor" stroke-width="2"/>' +
  '<line x1="25" y1="18" x2="19" y2="24" stroke="currentColor" stroke-width="2"/>' +
  '<path d="M14 23c1-1 3-1 4 0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
  "</svg>";

const ACTIVE_TINT = 0xffed4245; // #ed4245 (same red as hyyven/Vencord-FakeDeafen)

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

/** Whether Fake Deafen is currently active (persisted in phoenix.storage). */
let active = Boolean(phoenix.storage.get("enabled"));

/** @type {Phoenix.ButtonRemover | null} */
let accountButton = null;

/** @type {Array<Phoenix.Remover>} */
const removers = [];

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

const settings = phoenix.settings.define({
  fakeDeafen: {
    type: "switch",
    title: "Fake Deafen",
    description: "Send self_deaf = true to Discord while keeping your local audio on.",
    default: true,
  },
  fakeMute: {
    type: "switch",
    title: "Fake Mute",
    description: "Send self_mute = true to Discord while keeping your mic active.",
    default: true,
  },
  fakeCam: {
    type: "switch",
    title: "Fake Camera Off",
    description: "Send self_video = false to Discord.",
    default: false,
  },
  showAccountButton: {
    type: "switch",
    title: "Show account bar toggle button",
    description: "Add a quick toggle button next to Mute/Deafen in the bottom-left account bar.",
    default: true,
    onChange() {
      syncAccountButton();
    },
  },
  enableKeybind: {
    type: "switch",
    title: "Enable Ctrl+Shift+Q keybind",
    description: "Toggle Fake Deafen with Ctrl+Shift+Q while Discord is focused.",
    default: true,
    onChange() {
      syncShortcut();
    },
  },
  toggleNow: {
    type: "button",
    title: "Toggle Fake Deafen",
    description: "Turn Fake Deafen on or off.",
    onPress() {
      toggleFakeDeafen();
    },
  },
});

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

function buttonState() {
  return {
    icon: active ? ICON_ON_SVG : ICON_OFF_SVG,
    label: active ? "Disable Fake Deafen" : "Enable Fake Deafen",
    tint: active ? ACTIVE_TINT : null,
  };
}

function updateButton() {
  if (!accountButton) return;
  try {
    accountButton.update(buttonState());
  } catch {
    // ignore
  }
}

async function refreshVoiceState() {
  if (typeof phoenix.discord?.command !== "function") return false;
  try {
    const info = await phoenix.discord.command("voice_connection_info");
    if (!info) return false;
    await phoenix.discord.command("toggle_self_mute");
    await phoenix.sleep(60);
    await phoenix.discord.command("toggle_self_mute");
    return true;
  } catch {
    return false;
  }
}

function toggleFakeDeafen() {
  active = !active;
  try {
    phoenix.storage.set("enabled", active);
  } catch {
    // ignore
  }
  updateButton();
  refreshVoiceState().then((refreshed) => {
    if (refreshed) {
      phoenix.ui.toast(active ? "Fake Deafen ON" : "Fake Deafen OFF");
    } else {
      phoenix.ui.toast(
        active
          ? "Fake Deafen ON — will apply when you join a VC."
          : "Fake Deafen OFF"
      );
    }
  });
}

function syncAccountButton() {
  if (accountButton) {
    accountButton();
    accountButton = null;
  }
  if (!settings.showAccountButton) return;
  if (typeof phoenix.ui.addAccountButton !== "function") return;

  const state = buttonState();
  accountButton = phoenix.ui.addAccountButton({
    icon: state.icon,
    label: state.label,
    tint: state.tint ?? undefined,
    onPress() {
      toggleFakeDeafen();
    },
  });
}

// ---------------------------------------------------------------------------
// Gateway op 4 (VOICE_STATE_UPDATE) interceptor
// ---------------------------------------------------------------------------

if (typeof phoenix.gateway?.onSend === "function") {
  removers.push(
    phoenix.gateway.onSend(4, (payload) => {
      if (!active) return;
      if (!payload || !payload.channel_id) return; // never interfere with disconnecting

      if (settings.fakeDeafen) payload.self_deaf = true;
      if (settings.fakeMute) payload.self_mute = true;
      if (settings.fakeCam) payload.self_video = false;
      return payload;
    })
  );
} else {
  phoenix.log.warn("phoenix.gateway.onSend is unavailable on this client.");
}

// ---------------------------------------------------------------------------
// Slash command & lifecycle
// ---------------------------------------------------------------------------

removers.push(
  phoenix.commands.register({
    name: "fakedeafen",
    description: "Toggle Fake Deafen on or off",
    execute() {
      toggleFakeDeafen();
    },
  })
);

/** @type {Phoenix.Remover | null} */
let shortcutRemover = null;

function syncShortcut() {
  if (shortcutRemover) {
    shortcutRemover();
    shortcutRemover = null;
  }
  if (!settings.enableKeybind) return;
  if (typeof phoenix.ui.addShortcut !== "function") return;
  shortcutRemover = phoenix.ui.addShortcut({
    key: "q",
    ctrl: true,
    shift: true,
    run() {
      toggleFakeDeafen();
    },
  });
}

syncAccountButton();
syncShortcut();

phoenix.onUnload(() => {
  if (accountButton) {
    accountButton();
    accountButton = null;
  }
  if (shortcutRemover) {
    shortcutRemover();
    shortcutRemover = null;
  }
  for (const remove of removers) {
    try {
      remove();
    } catch {
      // ignore
    }
  }
  removers.length = 0;
});
