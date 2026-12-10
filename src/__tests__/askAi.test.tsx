import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { getApps, initializeApp } from 'firebase/app';
import { getAI, getGenerativeModel } from 'firebase/ai';
import { AskAiOverlay } from '@/components/features/AskAiOverlay';
import { strings } from '@/content/strings';
import {
  AI_FIREBASE_APP_NAME,
  askTaprofindAi,
  buildLocalCitizenContext,
} from '@/services/aiAssistant';
import { usePreferencesStore } from '@/store/preferences';
import { TEST_CATALOG } from '@/testing/fixtures';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const mockEnv = {
  projectId: 'taprofind-web',
  webApiKey: 'web-key',
  webAuthDomain: 'taprofind-web.firebaseapp.com',
  webAppId: 'web-app',
  messagingSenderId: '123',
  appCheckWebSiteKey: '',
  appCheckDebug: false,
  aiProjectId: 'taprofindai',
  aiApiKey: 'ai-test-key',
  aiAppId: '1:569001896007:android:a3dbbaf80f9f2215e32962',
  aiMessagingSenderId: '569001896007',
  aiStorageBucket: 'taprofindai.firebasestorage.app',
};

jest.mock('@/config/env', () => ({
  get env() {
    return mockEnv;
  },
}));

const mockSendMessage = jest.fn();
const mockStartChat = jest.fn(() => ({ sendMessage: mockSendMessage }));

jest.mock('firebase/app', () => ({
  getApps: jest.fn(() => []),
  initializeApp: jest.fn((_cfg: unknown, name: string) => ({ name })),
}));

jest.mock('firebase/ai', () => ({
  GoogleAIBackend: jest.fn(),
  getAI: jest.fn(() => ({ backend: 'google-ai' })),
  getGenerativeModel: jest.fn(() => ({ startChat: mockStartChat })),
}));

beforeEach(() => {
  jest.clearAllMocks();
  usePreferencesStore.setState({ selectedLanguage: 'en', themeMode: 'light' });
  jest.mocked(getApps).mockReturnValue([]);
  mockSendMessage.mockResolvedValue({
    response: { text: () => 'Call 1987 for the Ceylon Electricity Board hotline.' },
  });
});

describe('Taprofind Ask AI service & popup UI', () => {
  it('uses a dedicated named Firebase app for taprofindai and sends grounded context', async () => {
    const context = buildLocalCitizenContext(
      'Ceylon Electricity Board hotline',
      [],
      [
        {
          id: 'ag_ceb',
          name: 'Ceylon Electricity Board',
          website: 'https://www.ceb.lk/',
          hotline: '1987',
          email: '',
          hours: '',
          address: 'No. 50, Sir Chittampalam A. Gardiner Mawatha, Colombo 02',
          geo: null,
          mapsUrl: '',
          area: 'Colombo',
          iconName: 'Building2',
          contacts: [],
          offices: [],
        },
      ],
    );
    expect(context).toContain('Ceylon Electricity Board');
    expect(context).toContain('1987');

    const reply = await askTaprofindAi({
      question: 'Ceylon Electricity Board hotline',
      history: [],
      language: 'en',
    });

    expect(reply).toBe('Call 1987 for the Ceylon Electricity Board hotline.');
    expect(initializeApp).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: 'taprofindai',
        appId: '1:569001896007:android:a3dbbaf80f9f2215e32962',
      }),
      AI_FIREBASE_APP_NAME,
    );
    expect(getAI).toHaveBeenCalled();
    expect(getGenerativeModel).toHaveBeenCalled();
  });

  it('keeps the guide confidence and matches Sinhala and Tamil vowel signs', async () => {
    const title = 'ජාතික හැඳුනුම්පත';
    const guides = [
      { ...TEST_CATALOG, title, confidence: 'secondary_source' as const },
      { ...TEST_CATALOG, title: 'சான்றிதழ்', locale: 'ta' as const, confidence: 'unverified' as const },
      { ...TEST_CATALOG, title: 'Official passport' },
    ];
    expect(buildLocalCitizenContext(`${title}?`, guides, [])).toContain('Source confidence: secondary source');
    expect(buildLocalCitizenContext('சான்றிதழ்?', guides, [])).toContain('Source confidence: unverified');
    expect(buildLocalCitizenContext('passport', guides, [])).toContain('Source confidence: officially confirmed');

    await askTaprofindAi({ question: title, history: [], language: 'si', guides });
    expect(mockSendMessage).toHaveBeenCalledWith(expect.stringContaining('Taprofind cached references:'));
    expect(mockSendMessage).toHaveBeenCalledWith(expect.stringContaining('Source confidence: secondary source'));
    expect(mockSendMessage).toHaveBeenCalledWith(expect.not.stringContaining('verified local reference'));
  });

  it('opens the popup chat window from the floating Ask AI pill and renders AI replies', async () => {
    const { getByText, getByPlaceholderText, getByLabelText, unmount } = await render(
      <AskAiOverlay />,
    );

    expect(getByText('Ask AI')).toBeTruthy();
    await fireEvent.press(getByLabelText('Open Taprofind AI assistant'));

    expect(getByText('Taprofind AI')).toBeTruthy();
    expect(getByText(strings.ai.disclaimer)).toBeTruthy();
    const input = getByPlaceholderText('Ask a question...');
    await fireEvent.changeText(input, 'CEB hotline?');
    await fireEvent.press(getByLabelText('Send message'));

    await waitFor(() =>
      expect(getByText('Call 1987 for the Ceylon Electricity Board hotline.')).toBeTruthy(),
    );
    await unmount();
  });

  it('clears previous chat messages and error banner when app language changes', async () => {
    usePreferencesStore.setState({ selectedLanguage: 'si', themeMode: 'light' });
    mockSendMessage.mockRejectedValueOnce(new Error('network error'));

    const { getByText, queryByText, unmount } = await render(<AskAiOverlay />);

    await fireEvent.press(getByText('Ask AI'));
    // Tap the first Sinhala quick prompt to populate a message and trigger the error banner
    await fireEvent.press(getByText('ජාතික හැඳුනුම්පතක් සඳහා අවශ්‍ය ලේඛන මොනවාද?'));

    await waitFor(() =>
      expect(getByText(/Taprofind AI වෙත සම්බන්ධ විය නොහැක/)).toBeTruthy(),
    );

    // Switch language to English — old Sinhala messages and error banner should clear
    await act(() => usePreferencesStore.setState({ selectedLanguage: 'en' }));

    await waitFor(() => {
      expect(queryByText('ජාතික හැඳුනුම්පතක් සඳහා අවශ්‍ය ලේඛන මොනවාද?')).toBeNull();
      expect(queryByText(/Taprofind AI වෙත සම්බන්ධ විය නොහැක/)).toBeNull();
    });
    await unmount();
  });

  it.each(['clear', 'language change', 'close'] as const)(
    'ignores a stale request after %s and accepts a new message',
    async (action) => {
      let finishOldRequest: () => void = () => {};
      let finishNewRequest: () => void = () => {};
      mockSendMessage
        .mockImplementationOnce(() => new Promise((resolve, reject) => {
          finishOldRequest = () => {
            if (action === 'close') reject(new Error('network error'));
            else resolve({ response: { text: () => 'Stale reply' } });
          };
        }))
        .mockImplementationOnce(() => new Promise((resolve) => {
          finishNewRequest = () => resolve({ response: { text: () => 'Current reply' } });
        }));

      const screen = await render(<AskAiOverlay />);
      await fireEvent.press(screen.getByLabelText(strings.ai.openA11y));
      await fireEvent.press(screen.getByText(strings.ai.prompt1));
      expect(mockSendMessage).toHaveBeenCalledTimes(1);

      if (action === 'clear') {
        await fireEvent.press(screen.getByLabelText(strings.ai.clearA11y));
      } else if (action === 'close') {
        await fireEvent.press(screen.getAllByLabelText(strings.ai.closeA11y)[0]!);
        await fireEvent.press(screen.getByLabelText(strings.ai.openA11y));
      } else {
        await act(() => usePreferencesStore.setState({ selectedLanguage: 'si' }));
        await act(() => usePreferencesStore.setState({ selectedLanguage: 'en' }));
      }

      await fireEvent.changeText(screen.getByPlaceholderText(strings.ai.inputPlaceholder), 'New question');
      await fireEvent.press(screen.getByLabelText(strings.ai.sendA11y));
      expect(mockSendMessage).toHaveBeenCalledTimes(2);
      expect(mockStartChat).toHaveBeenLastCalledWith({ history: [] });

      await act(async () => finishOldRequest());
      expect(screen.queryByText('Stale reply')).toBeNull();
      expect(screen.queryByText(strings.ai.errorNetwork)).toBeNull();
      expect(screen.getByText(strings.ai.thinking)).toBeTruthy();

      await act(async () => finishNewRequest());
      expect(await screen.findByText('Current reply')).toBeTruthy();
      expect(screen.queryByText(strings.ai.thinking)).toBeNull();
      await screen.unmount();
    },
  );

  it('passes only completed exchanges to Gemini after a failed turn', async () => {
    const now = jest.spyOn(Date, 'now');
    let time = Date.now();
    now.mockImplementation(() => time);
    try {
      mockSendMessage
        .mockResolvedValueOnce({ response: { text: () => 'First answer' } })
        .mockRejectedValueOnce(new Error('network error'));
      const screen = await render(<AskAiOverlay />);
      await fireEvent.press(screen.getByLabelText(strings.ai.openA11y));
      await fireEvent.press(screen.getByText(strings.ai.prompt1));
      await screen.findByText('First answer');

      time += 2_000;
      await fireEvent.changeText(screen.getByPlaceholderText(strings.ai.inputPlaceholder), 'Failed question');
      await fireEvent.press(screen.getByLabelText(strings.ai.sendA11y));
      await screen.findByText(strings.ai.errorNetwork);

      time += 2_000;
      await fireEvent.changeText(screen.getByPlaceholderText(strings.ai.inputPlaceholder), 'Follow-up');
      await fireEvent.press(screen.getByLabelText(strings.ai.sendA11y));
      expect(mockStartChat).toHaveBeenLastCalledWith({ history: [
        { role: 'user', parts: [{ type: 'text', text: strings.ai.prompt1 }] },
        { role: 'model', parts: [{ type: 'text', text: 'First answer' }] },
      ] });
      await screen.findByText('Call 1987 for the Ceylon Electricity Board hotline.');
      await screen.unmount();
    } finally {
      now.mockRestore();
    }
  });
});
