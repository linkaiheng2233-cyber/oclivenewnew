/** app — en. */
export default {
  app: {
    minimalRole: {
      select: 'Use a minimal role',
      active: 'Minimal role · Basic text',
      assetRoot: 'Local asset root (absolute path)',
      definitionReference: 'Logical definition file (relative to the asset root)',
      bind: 'Bind to main chat',
      return: 'Return to rich role',
      stopWaiting: 'Stop waiting',
      scope: 'Basic text can retrieve material from this conversation. Relationships, scenes, portraits, personality, adult interaction, plugin tools, voice, saved history and role settings are unavailable. Messages remain in this view and are not shared after switching.',
      validationHint: 'Binding does not mean loaded. The Host checks files and the model on send. Stop waiting discards the UI result; the Host may continue generating.',
    },
    locale: {
      label: 'Language',
      system: 'Match system',
      zhCN: '中文',
      enUS: 'English',
    },
    connectivity: {
      pluginIndexOffline: 'The GitHub plugin index (plugins.json) could not be refreshed online; using local cache.',
      dismiss: 'Dismiss',
    },
    theme: {
      system: 'Match system',
      light: 'Light',
      dark: 'Dark',
    },
    defaultRoleName: 'Mumu',
    /** Browser tab title (keep in sync with index.html inline bootstrap) */
    documentTitle: 'OCLive Chat Pro',
    more: {
      collapse: 'Collapse',
      more: 'More',
      ariaMoreFeatures: 'More options',
      interactionMode: 'Interaction mode',
      interactionImmersiveHint:
        'Story mode: time flows, scenes change, and relationships shift when you are away.',
      interactionPureChatHint:
        'Daily chat: focus on dialogue and personality with a simpler first impression.',
      interactionImmersive: 'Story mode',
      interactionPureChat: 'Daily chat',
      identity: 'Identity',
      identityHelp:
        'How you relate to the character (friend, partner, etc.); affects dialogue and stats. Different from the pack’s core personality file (core_personality.txt).',
      ui: 'Appearance',
      uiHint1:
        'A− / A+ font steps are shared with the pack editor and launcher and are saved locally.',
      uiHint2: 'Light / dark / system theme is also remembered.',
      appearanceToolbar: 'Appearance & text size',
      scaleGroup: 'UI scale',
      shrinkTitle: 'Smaller',
      shrinkAria: 'Decrease UI scale',
      scaleRelativeTitle: 'Relative to default: {label}',
      enlargeTitle: 'Larger',
      enlargeAria: 'Increase UI scale',
      themeTitle: 'Theme: {label} (click to cycle)',
      settingsEntry: 'Settings',
      shortcutHelp: 'Shortcuts',
      openSettings: '⚙ Settings',
      debug: 'Debug',
      debugHelp:
        'Developer tools: favorability, memory, policy reload, etc. Ctrl+Shift+D toggles this panel; Esc closes “More” first when it is open.',
      openDebugPanel: 'Open debug panel',
      virtualTime: 'Virtual time',
      virtualTimeHint1:
        'In-story time, independent from the real clock. Click the time to open the wheel.',
      virtualTimeHint2:
        'Use quick buttons to advance; some packs trigger scenes or monologues after jumps.',
      narrativeScene: 'Narrative scene',
      narrativeSceneHelp:
        'The scene you are narrating; matches pack scene config. Switching may fold chat history.',
      characterAt: 'Character at: {label}',
      pluginBtnSimple: 'Plugin manager',
      pluginMarket: 'Plugin market',
      modelManager: 'Model management',
      settingsTileHelp:
        'Shortcuts, settings, plugins, and models in one place.\n\nCtrl+Shift+S settings; '
        + 'Ctrl+Shift+F installed plugins; Ctrl+Shift+M model management; Ctrl+Shift+D debug panel.',
    },
    toast: {
      remoteLifeOn: 'Remote inner voice enabled',
      remoteLifeOff: 'Remote inner voice disabled',
      interactionImmersive: 'Switched to Story mode',
      interactionPureChat: 'Switched to Daily chat',
      pluginsStoryModeOnly: 'Plugins are available in Story mode only',
      layoutResetOk: 'Restored the pack’s recommended layout.',
      layoutResetFailPrefix: 'Restore failed: ',
      noRolesScanned:
        'No usable role packs found (roles folder empty or validation failed). Check the roles path; for dev, set OCLIVE_ROLES_DIR to the repo roles folder.',
      fallbackReply:
        'A fallback reply was shown. Retype your message and send it when connected.',
      fallbackRestore: 'Fallback reply shown. Once connected, select Restore text, review it and press Send.',
      chatPersistFailed:
        'Reply was sent but saving chat history failed. Your message may not appear after reload.',
      roleSwitched: 'Switched role: {id}',
      relationSetPerScene: 'Scene identity set: {name}',
      relationSetGlobal: 'Identity set: {name}',
      pluginInstalledFromWeb: 'Installed plugin from web link: {id}',
      pluginLinkInvalid: 'Use an HTTPS repository URL without credentials or query parameters.',
      pluginProtocolConfirm: 'A web page requested installation from:\n{source}\n\nThis repository code has not been verified. Continue only if you trust its source. Review its code and permissions after installation; high-risk capabilities require separate authorization. Install?',
      pluginReviewSource:
        'Plugin {id} installed at {path}. Review manifest.json and source before use; high-risk permissions require explicit host grants.',
      pluginFilesChanged: 'Plugin files changed; refreshed',
      eggUnlocked: 'Easter egg unlocked: Windows 98 skin enabled.',
    },
    sceneTransition: {
      going: 'Going to “{label}”…',
    },
    sidebar: {
      favorability: 'Favorability',
      lifeNow: 'Now: {label}',
      scheduleInference: 'Schedule hint',
    },
    floatingSlot: 'Floating plugin slot',
    narrativeAside: {
      aria: 'Narrative & inner monologue',
      title: 'Narrative & inner monologue',
    },
    scene: {
      selectDestinationFirst: 'Pick a destination first',
      toastTogether: 'Arrived (together)',
      toastNarrativeOnly: 'Narrative scene updated (character did not move)',
      systemLine:
        'Narrative scene is now “{narrative}”; character remains at “{character}”.',
    },
    hotkeyHost: {
      pluginDialogAria: 'Plugin quick window',
      notFoundDialogAria: 'Plugin not found',
      cannotOpenTitle: 'Cannot open plugin page',
      notFoundBody:
        'The current role bootstrap has no UI for {plugin} in slot {slot}. Enable the plugin, unhide that slot, and save plugin settings.',
      launcherDialogAria: 'Launchable plugins',
      launcherTitle: 'Plugin catalog',
      noPlugins: 'No directory plugins scanned.',
    },
    helpHintAria: 'View help',
    helpHintCloseAria: 'Close help',
    roleSelector: {
      role: '🎭 Role',
      identity: '👤 Identity',
    },
  },
}
