import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { VoiceAssistantApi } from '../src/assistant/useVoiceAssistant';
import { LANGUAGES } from '../src/assistant/languages';
import { getUiStrings } from '../src/assistant/ui';
import { LanguagePicker } from '../src/assistant/LanguagePicker';
import { Nivara } from '../src/assistant/Nivara';
import { NivaraDock } from '../src/assistant/NivaraDock';
import { NivaraOverlay } from '../src/assistant/NivaraOverlay';

vi.mock('../src/hooks/useModalBehavior', () => ({ useModalBehavior: vi.fn() }));

function assistant(overrides: Partial<VoiceAssistantApi> = {}): VoiceAssistantApi {
  return {
    isOpen: true,
    open: vi.fn(),
    minimize: vi.fn(),
    endConversation: vi.fn(),
    messages: [{ id: 'greeting', role: 'assistant', text: 'Hello, I am Nivara.', lang: 'en', kind: 'greeting' }],
    state: 'idle',
    interimText: '',
    notice: null,
    clearNotice: vi.fn(),
    showConsent: false,
    grantConsentAndStart: vi.fn().mockResolvedValue(undefined),
    declineConsent: vi.fn(),
    startVoice: vi.fn(),
    stopListening: vi.fn(),
    pauseListening: vi.fn(),
    cancelCurrent: vi.fn(),
    submitText: vi.fn(),
    langSetting: 'auto',
    setLangSetting: vi.fn(),
    activeLang: 'en',
    ui: getUiStrings('en'),
    recognitionSupported: true,
    synthesisSupported: true,
    voicesLoaded: true,
    langHasVoice: true,
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
});

describe('Nivara cartoon mascot', () => {
  it('renders an original accessible SVG sprite and state-specific expressions', () => {
    const { rerender } = render(<Nivara state="idle" />);
    expect(screen.getByRole('img', { name: /Nivara.*snow-sprite/ })).toBeInTheDocument();
    expect(screen.getByTestId('nivara-mascot-svg')).toHaveAttribute('data-state', 'idle');
    expect(document.querySelector('.nivara-eye-open')).toBeInTheDocument();
    expect(document.querySelector('.nivara-hood')).toBeInTheDocument();
    expect(document.querySelector('.nivara-scarf')).toBeInTheDocument();
    expect(document.querySelector('.nivara-badge')).toBeInTheDocument();

    rerender(<Nivara state="listening" />);
    expect(screen.getByTestId('nivara-mascot-svg')).toHaveAttribute('data-state', 'listening');
    rerender(<Nivara state="speaking" />);
    expect(screen.getByTestId('nivara-mascot-svg')).toHaveAttribute('data-state', 'speaking');
    rerender(<Nivara state="happy" />);
    expect(screen.getByTestId('nivara-mascot-svg')).toHaveAttribute('data-state', 'happy');
  });

  it('offers a visible, keyboard-operable left dock and greeting bubble', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<NivaraDock onOpen={onOpen} ui={getUiStrings('en')} activeLang="en" />);
    const button = screen.getByTestId('nivara-dock-button');
    expect(button).toHaveAccessibleName(/Ask Nivara/);
    expect(screen.getByTestId('nivara-dock').className).toContain('left');
    expect(screen.getByTestId('nivara-dock-bubble')).toHaveTextContent(/Nivara/i);
    await user.click(button);
    expect(onOpen).toHaveBeenCalledOnce();
  });
});

describe('Nivara language picker', () => {
  it('offers Auto-detect and all 13 authored languages and selects a language', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <LanguagePicker
        setting="auto"
        activeLang="en"
        voices={[]}
        synthesisSupported={false}
        voicesLoaded
        onChange={onChange}
      />,
    );
    await user.click(screen.getByTestId('language-trigger'));
    expect(screen.getByTestId('language-menu')).toBeInTheDocument();
    expect(screen.getByTestId('language-option-auto')).toBeInTheDocument();
    expect(LANGUAGES).toHaveLength(13);
    for (const language of LANGUAGES) expect(screen.getByTestId(`language-option-${language.code}`)).toBeInTheDocument();
    expect(screen.getByTestId('language-option-kn')).toHaveAttribute('data-has-voice', 'false');
    await user.click(screen.getByTestId('language-option-hi'));
    expect(onChange).toHaveBeenCalledWith('hi');
    await waitFor(() => expect(screen.queryByTestId('language-menu')).not.toBeInTheDocument());
  });

  it('supports arrow key selection and RTL-aware Arabic labels', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <LanguagePicker
        setting="en"
        activeLang="en"
        voices={[]}
        synthesisSupported
        voicesLoaded={false}
        onChange={onChange}
      />,
    );
    const trigger = screen.getByTestId('language-trigger');
    trigger.focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledWith('kn');
    await user.click(trigger);
    expect(screen.getByTestId('language-option-ar').querySelector('[dir="rtl"]')).toBeInTheDocument();
  });
});

describe('Nivara overlay states', () => {
  it('presents explicit microphone/browser-service consent with a text-only choice', async () => {
    const user = userEvent.setup();
    const grantConsentAndStart = vi.fn().mockResolvedValue(undefined);
    const declineConsent = vi.fn();
    render(
      <NivaraOverlay
        assistant={assistant({ showConsent: true, grantConsentAndStart, declineConsent })}
      />,
    );
    expect(screen.getByTestId('nivara-overlay')).toHaveAttribute('role', 'dialog');
    expect(screen.getByTestId('nivara-consent')).toHaveTextContent(/Use your microphone/i);
    expect(screen.getByTestId('nivara-consent')).toHaveTextContent(/browser/i);
    await user.click(screen.getByTestId('consent-type'));
    expect(declineConsent).toHaveBeenCalledOnce();
  });

  it('shows the recognized transcript and a listening status without claiming a final answer', () => {
    render(
      <NivaraOverlay
        assistant={assistant({
          state: 'listening',
          interimText: 'Will it rain tomorrow?',
          messages: [
            { id: 'welcome', role: 'assistant', text: 'Ask about weather.', lang: 'en', kind: 'greeting' },
          ],
        })}
      />,
    );
    expect(screen.getByTestId('nivara-status')).toHaveAttribute('data-state', 'listening');
    expect(screen.getByTestId('nivara-interim')).toHaveTextContent('Will it rain tomorrow?');
    expect(screen.getByTestId('nivara-listening-hint')).toBeInTheDocument();
    expect(screen.queryByTestId('nivara-transcript')).not.toBeInTheDocument();
  });

  it('shows transcript, text answer, speaking state, cancel, and unsupported-browser fallback', async () => {
    const user = userEvent.setup();
    const cancelCurrent = vi.fn();
    const { rerender } = render(
      <NivaraOverlay
        assistant={assistant({
          state: 'speaking',
          messages: [
            { id: 'q', role: 'user', text: 'What is the weather in London?', lang: 'en', via: 'voice' },
            { id: 'a', role: 'assistant', text: 'It is rainy in London.', lang: 'en', kind: 'answer' },
          ],
          cancelCurrent,
        })}
      />,
    );
    expect(screen.getByTestId('nivara-transcript')).toHaveTextContent('What is the weather in London?');
    expect(screen.getByTestId('nivara-answer')).toHaveTextContent('It is rainy in London.');
    expect(screen.getByTestId('nivara-status')).toHaveAttribute('data-state', 'speaking');
    await user.click(screen.getByTestId('nivara-cancel'));
    expect(cancelCurrent).toHaveBeenCalledOnce();

    rerender(
      <NivaraOverlay
        assistant={assistant({
          recognitionSupported: false,
          synthesisSupported: false,
          voicesLoaded: true,
          langHasVoice: false,
        })}
      />,
    );
    expect(screen.getByTestId('nivara-capability-line')).toHaveTextContent(/isn't available/i);
    await user.click(screen.getByTestId('nivara-mic'));
    expect(screen.getByTestId('nivara-input')).toBeInTheDocument();
  });

  it('handles open, close and end actions, and applies Arabic RTL', async () => {
    const user = userEvent.setup();
    const minimize = vi.fn();
    const endConversation = vi.fn();
    const { rerender } = render(
      <NivaraOverlay assistant={assistant({ minimize, endConversation })} />,
    );
    await user.click(screen.getByTestId('nivara-minimize'));
    expect(minimize).toHaveBeenCalledOnce();
    await user.click(screen.getByTestId('nivara-end'));
    expect(endConversation).toHaveBeenCalledOnce();

    rerender(<NivaraOverlay assistant={assistant({ activeLang: 'ar', ui: getUiStrings('ar'), langSetting: 'ar' })} />);
    expect(screen.getByTestId('nivara-overlay')).toHaveAttribute('dir', 'rtl');
    expect(screen.getByTestId('nivara-input')).toHaveAttribute('dir', 'rtl');
  });
});
