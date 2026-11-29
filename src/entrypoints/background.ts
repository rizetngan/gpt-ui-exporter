import { checkUpdate } from '../lib/update';
export default defineBackground(() => {
  let checking = false;
  async function check() {
    if (checking) return;
    checking = true;
    try {
      const update = await checkUpdate();
      await chrome.storage.local.set({ releaseUpdate: update });
      const { skippedUpdate } = await chrome.storage.local.get('skippedUpdate');
      await chrome.action.setBadgeText({text: update && skippedUpdate !== update.version ? 'NEW' : ''});
      await chrome.action.setBadgeBackgroundColor({color: '#2563eb'});
    } catch { /* Offline or rate limited: preserve last known result. */ }
    finally { checking = false; }
  }
  chrome.runtime.onInstalled.addListener(() => { void chrome.alarms.create('release-update', {delayInMinutes: 0.5, periodInMinutes: 360}); });
  chrome.runtime.onStartup.addListener(() => { void check(); void chrome.alarms.create('release-update', {periodInMinutes: 360}); });
  chrome.alarms.onAlarm.addListener(alarm => { if (alarm.name === 'release-update') void check(); });
  chrome.runtime.onMessage.addListener((message, _sender, respond) => {
    if (message?.type === 'CHECK_RELEASE_UPDATE') { void check().then(() => respond(true)); return true; }
    return false;
  });
});
