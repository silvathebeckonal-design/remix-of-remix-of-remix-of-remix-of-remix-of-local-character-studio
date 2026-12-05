import type { AppPreferences } from './preferences';
let audio: AudioContext | undefined;
export function prepareFeedback(preferences: AppPreferences) {
  if (preferences.haptics) navigator.vibrate?.(12);
  if (preferences.sound && typeof AudioContext !== 'undefined') { audio ??= new AudioContext(); void audio.resume(); }
}
export function replyFeedback(preferences: AppPreferences, characterName: string) {
  if (preferences.sound && audio?.state === 'running') {
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.type = 'sine'; oscillator.frequency.value = 660; gain.gain.setValueAtTime(0.035, audio.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.15);
    oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + 0.15);
  }
  if (preferences.notifications && document.hidden && typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification('msg.ai', { body: `${characterName} replied.`, tag: 'msgai-reply' });
}
