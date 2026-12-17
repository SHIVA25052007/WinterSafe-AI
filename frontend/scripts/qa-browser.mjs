/** Browser-only shims for repeatable UI evidence. They never ship with the app. */
export async function installDemoSpeechShim(context, { denyMicrophone = false } = {}) {
  await context.addInitScript(({ denyMicrophone: shouldDeny }) => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: async () => {
          if (shouldDeny) throw new DOMException('Denied by the visual QA harness', 'NotAllowedError');
          return { getTracks: () => [{ stop() {} }] };
        },
      },
    });

    class DemoRecognition {
      start() { queueMicrotask(() => this.onstart?.(new Event('start'))); }
      stop() { queueMicrotask(() => this.onend?.(new Event('end'))); }
      abort() { this.stop(); }
    }
    window.SpeechRecognition = DemoRecognition;
    window.webkitSpeechRecognition = DemoRecognition;

    class DemoUtterance {
      constructor(text) {
        this.text = text;
        this.lang = 'en-US';
        this.voice = null;
        this.rate = 1;
        this.pitch = 1;
        this.volume = 1;
        this.onstart = null;
        this.onend = null;
        this.onerror = null;
      }
    }
    const voice = { name: 'QA-only synthetic voice', lang: 'en-US', localService: true, default: true, voiceURI: 'qa-only' };
    const listeners = new Map();
    const synthesis = {
      getVoices: () => [voice],
      addEventListener: (type, listener) => listeners.set(type, listener),
      removeEventListener: (type) => listeners.delete(type),
      cancel() {},
      speak(utterance) {
        window.setTimeout(() => utterance.onstart?.(new Event('start')), 50);
        window.setTimeout(() => utterance.onend?.(new Event('end')), 7000);
      },
    };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synthesis });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: DemoUtterance });
    for (const listener of listeners.values()) listener(new Event('voiceschanged'));
  }, { denyMicrophone });
}
