import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, renderHook, waitFor } from '@testing-library/react-native';
import { RecentSearchRow } from '@/components/features/RecentSearchRow';
import { Card } from '@/components/ui/Card';
import { DotBarChart, SplitBar } from '@/components/ui/DotBarChart';
import { FilterTableBar } from '@/components/ui/FilterTable';
import { ListRow } from '@/components/ui/ListRow';
import { LoadingState } from '@/components/ui/LoadingState';
import { MarkdownText } from '@/components/ui/MarkdownText';
import { SearchBar } from '@/components/ui/SearchBar';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatNumber } from '@/components/ui/StatNumber';
import { Toast } from '@/components/ui/Toast';
import { strings } from '@/content/strings';
import { usePreferencesStore } from '@/store/preferences';
import { fontFamilies } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

describe('Taprofind UI primitives', () => {
  afterEach(() => {
    usePreferencesStore.setState({ selectedLanguage: 'en', themeMode: 'light' });
  });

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

  it('keeps font families and typography metrics consistent across English, Sinhala, and Tamil', async () => {
    usePreferencesStore.setState({ selectedLanguage: 'en' });
    const enHook = await renderHook(() => useTheme());
    const enHeadingFont = enHook.result.current.fontFamilies.headingBold;
    const enBodyLineHeight = enHook.result.current.typography.body.lineHeight;
    const enTitleFont = enHook.result.current.typography.largeTitle.fontFamily;
    await enHook.unmount();

    usePreferencesStore.setState({ selectedLanguage: 'si' });
    const siHook = await renderHook(() => useTheme());
    expect(siHook.result.current.fontFamilies.headingBold).toBe(enHeadingFont);
    expect(siHook.result.current.typography.largeTitle.fontFamily).toBe(enTitleFont);
    expect(siHook.result.current.typography.body.lineHeight).toBe(enBodyLineHeight);
    await siHook.unmount();

    usePreferencesStore.setState({ selectedLanguage: 'ta' });
    const taHook = await renderHook(() => useTheme());
    expect(taHook.result.current.fontFamilies.headingBold).toBe(enHeadingFont);
    expect(taHook.result.current.typography.largeTitle.fontFamily).toBe(enTitleFont);
    expect(taHook.result.current.typography.body.lineHeight).toBe(enBodyLineHeight);
    await taHook.unmount();

    usePreferencesStore.setState({ selectedLanguage: 'en' });
  });

  it('renders Card variants, StatNumber, DotBarChart, SplitBar, and Toast primitives', async () => {
    const { getByText } = await render(
      <>
        <Card variant="dark">
          <StatNumber value={12} delta="guides" caption="Published" tone="dark" />
          <DotBarChart
            items={[
              { id: 'c1', label: 'ID', value: 8, highlighted: true },
              { id: 'c2', label: 'Tax', value: 4 },
            ]}
            tooltipValue="8"
            tone="dark"
          />
        </Card>
        <Card variant="brand">
          <SplitBar leftValue={3} rightValue={5} leftLabel="Done" rightLabel="Remaining" />
        </Card>
        <Toast visible message="Saved offline" tone="success" />
      </>,
    );

    expect(getByText('12')).toBeTruthy();
    expect(getByText('guides')).toBeTruthy();
    expect(getByText('8')).toBeTruthy();
    expect(getByText('Done')).toBeTruthy();
    expect(getByText('Saved offline')).toBeTruthy();
  });

  it('renders bold markdown spans and alerts when an unapproved link cannot open', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const { getByText } = await render(
      <MarkdownText>Bring **NIC** or visit [Unofficial](https://example.com).</MarkdownText>,
    );
    const boldNode = getByText('NIC');
    expect(boldNode.props.style).toEqual(expect.objectContaining({ fontFamily: fontFamilies.bodyBold }));

    await fireEvent.press(getByText('Unofficial'));
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith(strings.data.linkUnavailable));
    alertSpy.mockRestore();
  });
});
