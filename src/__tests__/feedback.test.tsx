import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import FeedbackScreen from '@/app/feedback';
import { strings } from '@/content/strings';
import { submitFeedback } from '@/repositories/feedbackRepository';

let mockServiceId: string | undefined;
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ serviceId: mockServiceId }),
  useRouter: () => ({ back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
}));
jest.mock('@/services/auth/AuthProvider', () => ({ useAuth: () => ({ user: { uid: 'citizen' } }) }));
jest.mock('@/components/ui/Screen', () => ({
  Screen: ({ children }: { children: React.ReactNode }) => children,
  usePageStyles: () => ({}),
}));
jest.mock('@/repositories/feedbackRepository', () => ({
  feedbackReference: () => ({ id: 'feedback-request' }),
  submitFeedback: jest.fn(async () => undefined),
}));

it.each([
  [undefined, 'feedback'],
  ['guide-id', 'content_issue'],
] as const)('validates feedback and keeps its guide association (%s)', async (serviceId, kind) => {
  mockServiceId = serviceId;
  jest.clearAllMocks();
  const client = new QueryClient();
  const screen = await render(
    <QueryClientProvider client={client}>
      <FeedbackScreen />
    </QueryClientProvider>,
  );
  const field = screen.getByLabelText(strings.feedback.message);
  expect(screen.queryByText(strings.feedback.linkedGuide) !== null).toBe(!!serviceId);
  await fireEvent.changeText(field, 'Short');
  await fireEvent.press(screen.getByText(strings.feedback.submit));
  expect(screen.getByText(strings.feedback.invalid)).toBeTruthy();
  expect(submitFeedback).not.toHaveBeenCalled();

  await fireEvent.changeText(field, 'Please update the documents list.');
  await fireEvent.press(screen.getByText(strings.feedback.submit));
  await waitFor(() => expect(screen.getByText(strings.feedback.success)).toBeTruthy());
  expect(submitFeedback).toHaveBeenCalledWith('citizen', 'feedback-request', {
    serviceId: serviceId ?? '',
    kind,
    message: 'Please update the documents list.',
  });
  await screen.unmount();
  client.clear();
});

it('retries a failed guide report with the same request id and message', async () => {
  mockServiceId = 'guide-id';
  jest.clearAllMocks();
  jest.mocked(submitFeedback).mockRejectedValueOnce(Object.assign(new Error('Offline'), { code: 'app/offline' }));
  const client = new QueryClient();
  const screen = await render(
    <QueryClientProvider client={client}>
      <FeedbackScreen />
    </QueryClientProvider>,
  );
  await fireEvent.changeText(screen.getByLabelText(strings.feedback.message), 'The document link needs updating.');
  await fireEvent.press(screen.getByText(strings.feedback.submit));
  const retry = await screen.findByText(strings.common.retry);
  expect(screen.getByText(strings.data.offlineWrite)).toBeTruthy();
  await fireEvent.press(retry);
  await screen.findByText(strings.feedback.success);
  expect(submitFeedback).toHaveBeenCalledTimes(2);
  expect(jest.mocked(submitFeedback).mock.calls[1]).toEqual(jest.mocked(submitFeedback).mock.calls[0]);
  await screen.unmount();
  client.clear();
});
