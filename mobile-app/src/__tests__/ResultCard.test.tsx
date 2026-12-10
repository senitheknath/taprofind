import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ResultCard } from '@/components/features/ResultCard';
import type { ServiceItem } from '@/domain/types';

const baseItem: Omit<ServiceItem, 'id' | 'type'> = {
  categoryId: 'passports-travel',
  title: 'Renew Sri Lankan Passport (All-Island)',
  agency: 'Dept. of Immigration & Emigration',
  description: 'Step-by-step online & one-day service process, fees, and required documents.',
  sourceDomain: 'immigration.gov.lk',
  sourceUrl: 'https://www.immigration.gov.lk/',
  verifiedDate: 'Verified 12 Nov 2026',
};

describe('ResultCard', () => {
  it.each([
    ['guide', 'GUIDE'],
    ['form', 'FORM'],
    ['gazette', 'GAZETTE'],
  ] as const)('renders %s badge variant accurately', async (type, expectedBadge) => {
    const item: ServiceItem = { ...baseItem, id: `item-${type}`, type };
    const { getByText } = await render(<ResultCard item={item} />);

    expect(getByText(expectedBadge)).toBeTruthy();
    expect(getByText(baseItem.title)).toBeTruthy();
    expect(getByText(baseItem.agency)).toBeTruthy();
    expect(getByText(baseItem.description)).toBeTruthy();
    expect(getByText(`Source: ${baseItem.sourceDomain}`)).toBeTruthy();
    expect(getByText('Verified 12 Nov 2026')).toBeTruthy();
  });

  it('omits verifiedDate when not provided and handles card press', async () => {
    const onPress = jest.fn();
    const item: ServiceItem = {
      id: 'item-no-date',
      categoryId: 'identity-civil',
      type: 'guide',
      title: 'Birth Certificate Copy (Sample data)',
      agency: "Registrar General's Department",
      description: 'Obtain a certified Sinhala, Tamil, or English birth certificate extract.',
      sourceDomain: 'immigration.gov.lk',
    };

    const { queryByText, getByText } = await render(<ResultCard item={item} onPress={onPress} />);
    expect(queryByText('Verified 12 Nov 2026')).toBeNull();

    await fireEvent.press(getByText('Birth Certificate Copy (Sample data)'));
    expect(onPress).toHaveBeenCalledWith(item);
  });
});
