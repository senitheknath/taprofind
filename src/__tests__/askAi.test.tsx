import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { getApps, initializeApp } from 'firebase/app';
import { getAI, getGenerativeModel } from 'firebase/ai';
import { AskAiOverlay } from '@/components/features/AskAiOverlay';
import {
  AI_FIREBASE_APP_NAME,
  askTaprofindAi,
  buildLocalCitizenContext,
} from '@/services/aiAssistant';
import { usePreferencesStore } from '@/store/preferences';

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

  it('opens the popup chat window from the floating Ask AI pill and renders AI replies', async () => {
    const { getByText, getByPlaceholderText, getByLabelText, unmount } = await render(
      <AskAiOverlay />,
    );

    expect(getByText('Ask AI')).toBeTruthy();
    await fireEvent.press(getByLabelText('Open Taprofind AI assistant'));

    expect(getByText('Taprofind AI')).toBeTruthy();
    const input = getByPlaceholderText('Ask a question...');
    await fireEvent.changeText(input, 'CEB hotline?');
    await fireEvent.press(getByLabelText('Send message'));

    await waitFor(() =>
      expect(getByText('Call 1987 for the Ceylon Electricity Board hotline.')).toBeTruthy(),
    );
    await unmount();
  });
});
