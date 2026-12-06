import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { RecentSearchRow } from '@/components/features/RecentSearchRow';
import { FilterTableBar } from '@/components/ui/FilterTable';
import { ListRow } from '@/components/ui/ListRow';
import { LoadingState } from '@/components/ui/LoadingState';
import { SearchBar } from '@/components/ui/SearchBar';
import { SegmentedControl } from '@/components/ui/SegmentedControl';

describe('Taprofind UI primitives', () => {
  it('renders LoadingState as accessible progress', async () => {
    const { getByRole } = await render(
      <LoadingState label="Syncing catalog..." />,
    );
    expect(getByRole('progressbar', { name: 'Syncing catalog...' })).toBeTruthy();
  });

  it('renders SearchBar, RecentSearchRow, ListRow, FilterTableBar, and SegmentedControl', async () => {
    const onSelectFilter = jest.fn();
    const onSeg = jest.fn();
    const onRightChip = jest.fn();
    const onRecent = jest.fn();
    const onSubmit = jest.fn();
    const onRow = jest.fn();

    const { getByText, getByLabelText } = await render(
      <>
        <SearchBar
          accessibilityLabel="Search guides"
          onSubmit={onSubmit}
          rightChipLabel="EN"
          onPressRightChip={onRightChip}
        />
        <RecentSearchRow
          item={{ id: 'r1', query: 'passport' }}
          subtitle="Recent"
          onPress={onRecent}
          showDivider
        />
        <ListRow
          iconName="Bookmark"
          title="Saved Guides"
          rightLabel="Offline"
          onPress={onRow}
          showDivider
        />
        <FilterTableBar
          filters={[
            { key: 'all', label: 'All Types', count: 5 },
            { key: 'guide', label: 'Guides', dotTone: 'primary' },
          ]}
          selectedKey="all"
          onSelect={onSelectFilter}
          sortLabel="A–Z"
          onToggleSort={jest.fn()}
          summaryText="5 results loaded"
        />
        <SegmentedControl
          options={[
            { value: 'en', label: 'English' },
            { value: 'si', label: 'Sinhala' },
          ]}
          selectedValue="en"
          onSelect={onSeg}
        />
      </>,
    );

    await fireEvent(getByLabelText('Search guides'), 'submitEditing');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await fireEvent.press(getByText('EN'));
    expect(onRightChip).toHaveBeenCalledTimes(1);
    await fireEvent.press(getByText('passport'));
    expect(onRecent).toHaveBeenCalledTimes(1);
    await fireEvent.press(getByText('Saved Guides'));
    expect(onRow).toHaveBeenCalledTimes(1);
    expect(getByText('5 results loaded')).toBeTruthy();
    await fireEvent.press(getByText('Guides'));
    expect(onSelectFilter).toHaveBeenCalledWith('guide');
    await fireEvent.press(getByText('Sinhala'));
    expect(onSeg).toHaveBeenCalledWith('si');
  });
});
