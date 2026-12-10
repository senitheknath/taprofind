import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ResultCard } from '@/components/features/ResultCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { SearchBar } from '@/components/ui/SearchBar';
import { TabBar } from '@/components/ui/TabBar';
import type { ServiceItem } from '@/domain/types';

describe('Web UI primitives & feature components', () => {
  it('renders and clicks Button', () => {
    const onPress = vi.fn();
    render(<Button label="Continue" onPress={onPress} />);
    const btn = screen.getByRole('button', { name: 'Continue' });
    fireEvent.click(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders Badge and Chip', () => {
    const onSelect = vi.fn();
    render(
      <>
        <Badge type="guide" />
        <Chip label="Identity" selected onPress={onSelect} />
      </>,
    );
    expect(screen.getByText(/guide/i)).toBeInTheDocument();
    const chip = screen.getByRole('button', { name: 'Identity' });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(chip);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('submits SearchBar on Enter', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    render(<SearchBar value="passport" onChangeText={onChange} onSubmit={onSubmit} />);
    const input = screen.getByRole('searchbox');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('renders ResultCard and invokes onPress', () => {
    const item: ServiceItem = {
      id: 'passport_en',
      locale: 'en',
      type: 'guide',
      categoryId: 'identity',
      title: 'Apply for First Adult Passport',
      agency: 'Department of Immigration & Emigration',
      description: 'Step-by-step passport application guide.',
      sourceDomain: 'immigration.gov.lk',
      sourceUrl: 'https://immigration.gov.lk',
      verifiedDate: '2026-12-01',
    };
    const onPress = vi.fn();
    render(<ResultCard item={item} onPress={onPress} />);
    expect(screen.getByText('Apply for First Adult Passport')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Apply for First Adult Passport/i }));
    expect(onPress).toHaveBeenCalledWith(item);
  });

  it('renders all 5 citizen tabs in TabBar including News', () => {
    const onSelectTab = vi.fn();
    render(
      <MemoryRouter>
        <TabBar activeTab="home" onSelectTab={onSelectTab} />
      </MemoryRouter>,
    );
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(5);
    fireEvent.click(tabs[2]!);
    expect(onSelectTab).toHaveBeenCalledWith('news');
  });
});
