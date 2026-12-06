import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { CategoryGrid } from '@/components/features/CategoryGrid';
import { TEST_CATEGORIES } from '@/testing/fixtures';

describe('CategoryGrid', () => {
  it('renders supplied categories and dispatches the selected record', async () => {
    const onSelect = jest.fn();
    const { getAllByRole } = await render(
      <CategoryGrid categories={TEST_CATEGORIES} onSelectCategory={onSelect} compact />,
    );

    const tiles = getAllByRole('button');
    expect(tiles).toHaveLength(2);

    await fireEvent.press(tiles[0]!);
    expect(onSelect).toHaveBeenCalledWith(TEST_CATEGORIES[0]);
  });

  it('renders supplied category names in scrollable mode', async () => {
    const onSelect = jest.fn();
    const { getByText } = await render(
      <CategoryGrid categories={TEST_CATEGORIES} onSelectCategory={onSelect} scrollable />,
    );

    expect(getByText('Identity test category')).toBeTruthy();
    expect(getByText('Education test category')).toBeTruthy();
  });
});
