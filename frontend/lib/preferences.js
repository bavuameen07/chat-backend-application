const KEY = 'chit-chat-preferences';
const DEFAULTS = { compactMessages: false, desktopNotifications: false, messageSound: false };

export function getPreferences() {
  if (typeof window === 'undefined') return DEFAULTS;
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return DEFAULTS; }
}

export function savePreference(name, value) {
  const next = { ...getPreferences(), [name]: value };
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent('chit-chat:preferences', { detail: next }));
  return next;
}

export function notifyIncomingMessage({ title, message }) {
  if (typeof window === 'undefined' || document.visibilityState === 'visible') return;
  const preferences = getPreferences();
  if (preferences.desktopNotifications && 'Notification' in window && Notification.permission === 'granted') {
    new Notification(title || 'CHIT CHAT', { body: message?.text || 'New message', icon: '/stitch/auth-message-bubbles.png' });
  }
  if (preferences.messageSound && 'AudioContext' in window) {
    try {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = 740;
      gain.gain.setValueAtTime(0.035, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.12);
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.start(); oscillator.stop(context.currentTime + 0.12);
      oscillator.onended = () => context.close();
    } catch { /* Audio may be blocked until the user interacts with the page. */ }
  }
}
