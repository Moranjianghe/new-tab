import { onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';

function errorKey(code) {
  if (['not-allowed', 'service-not-allowed', 'NotAllowedError', 'SecurityError'].includes(code)) {
    return 'voice.denied';
  }
  if (['audio-capture', 'language-not-supported', 'NotSupportedError'].includes(code)) {
    return 'voice.unavailable';
  }
  return 'voice.failed';
}

export function useVoiceSearch(onResult) {
  const { locale } = useI18n();
  const listening = ref(false);
  const error = ref('');
  let active = null;

  function stop() {
    // Invalidate the session before aborting so late events cannot replace a new query.
    const previous = active;
    active = null;
    listening.value = false;
    error.value = '';
    try {
      previous?.abort();
    } catch {
      // The browser may already have closed the session.
    }
  }

  function toggle() {
    if (active) return stop();
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      error.value = 'voice.unavailable';
      return;
    }

    try {
      const session = new Recognition();
      active = session;
      error.value = '';
      listening.value = true;
      session.lang = locale.value;
      session.continuous = false;
      session.interimResults = false;

      session.onresult = (event) => {
        if (session !== active) return;
        const result = event.results[event.resultIndex ?? 0];
        if (result?.isFinal === false) return;
        const text = result?.[0]?.transcript?.trim();
        stop();
        if (text) onResult(text);
        else error.value = 'voice.failed';
      };
      session.onerror = (event) => {
        if (session !== active) return;
        stop();
        error.value = errorKey(event.error);
      };
      session.onend = () => {
        if (session !== active) return;
        active = null;
        listening.value = false;
        error.value = 'voice.failed';
      };
      session.start();
    } catch (cause) {
      stop();
      error.value = errorKey(cause.name);
    }
  }

  onBeforeUnmount(stop);
  return { listening, error, toggle, stop };
}
