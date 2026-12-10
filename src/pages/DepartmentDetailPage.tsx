import React, { useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { OfficeCard } from '@/components/features/OfficeCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { useStrings } from '@/content/useStrings';
import type { IconName } from '@/domain/types';
import type { LocalizedContact } from '@/hooks/useContacts';
import { useDepartments } from '@/hooks/useDepartments';
import { useTheme } from '@/theme/useTheme';
import { callNumber, isCallableNumber } from '@/utils/callNumber';
import { haptics } from '@/utils/haptics';
import { openMapsDirections } from '@/utils/openMaps';
import { safeOpenUrl } from '@/utils/safeOpenUrl';

type ContactActionKind = 'web' | 'phone' | 'email' | 'none';
const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

function normalizePhoneDigits(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('94') && digits.length >= 11) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

function formatContactLabelForDepartment(label: string, departmentName: string): string {
  const trimmedLabel = label.trim();
  const trimmedDept = departmentName.trim();
  if (!trimmedLabel || !trimmedDept) return trimmedLabel;
  if (trimmedLabel.toLowerCase().startsWith(`${trimmedDept.toLowerCase()} `)) {
    const remainder = trimmedLabel.slice(trimmedDept.length).replace(/^[\s–—:-]+/, '').trim();
    if (remainder.length >= 2) {
      return remainder.charAt(0).toUpperCase() + remainder.slice(1);
    }
  }
  return trimmedLabel;
}

function resolveContactIcon(type: string): IconName {
  if (type === 'website' || type === 'url') return 'Globe';
  if (type === 'office' || type === 'address' || type === 'location') return 'MapPin';
  if (type === 'email') return 'Mail';
  return 'Phone';
}

function classifyContactAction(item: LocalizedContact): ContactActionKind {
  const value = item.value.trim();
  if (!value) return 'none';
  if (value.startsWith('https://')) return 'web';
  if (item.type === 'address' || item.type === 'location') return 'none';
  if ((item.type === 'email' || value.includes('@')) && EMAIL_PATTERN.test(value)) return 'email';
  if (isCallableNumber(value)) return 'phone';
  return 'none';
}

function resolveValueIcon(actionKind: ContactActionKind, type: string): IconName {
  switch (actionKind) {
    case 'web':
      return 'ExternalLink';
    case 'email':
      return 'Mail';
    case 'phone':
      return 'Phone';
    case 'none':
      return type === 'office' || type === 'address' || type === 'location' ? 'MapPin' : 'Info';
  }
}

async function openEmailAddress(email: string): Promise<boolean> {
  if (!EMAIL_PATTERN.test(email)) return false;
  try {
    if (typeof window !== 'undefined') {
      window.location.href = `mailto:${email}`;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export default function DepartmentDetailPage() {
  const theme = useTheme();
  const strings = useStrings();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { departments, isPending, error, offline, refresh } = useDepartments();

  const department = useMemo(
    () => departments.find((item) => item.id === id) ?? null,
    [departments, id],
  );

  const contactPhoneDigits = useMemo(() => {
    const set = new Set<string>();
    for (const item of department?.contacts ?? []) {
      if (isCallableNumber(item.value)) {
        const normalized = normalizePhoneDigits(item.value);
        if (normalized) set.add(normalized);
      }
    }
    return set;
  }, [department?.contacts]);

  const showHeroHotline = Boolean(
    department?.hotline &&
      isCallableNumber(department.hotline) &&
      !contactPhoneDigits.has(normalizePhoneDigits(department.hotline)),
  );

  const branchOffices = useMemo(() => {
    if (!department) return [];
    const heroAddress = department.address.trim().toLowerCase();
    return department.offices.filter((office) => {
      if (office.id === `${department.id}_hq`) return false;
      const officeAddress = office.address.trim().toLowerCase();
      if (heroAddress && officeAddress && officeAddress === heroAddress) return false;
      return true;
    });
  }, [department]);

  const handleCall = useCallback(
    (number: string) => {
      void callNumber(number).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  const handleOpenWebsite = useCallback(
    (url: string) => {
      void safeOpenUrl(url).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  const handleOpenEmail = useCallback(
    (email: string) => {
      void openEmailAddress(email).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  const handleDirections = useCallback(
    (target: {
      mapsUrl?: string | null;
      geo?: { lat: number; lng: number } | null;
      address?: string;
      label?: string;
    }) => {
      void openMapsDirections(target).then((opened) => {
        if (!opened && typeof window !== 'undefined') window.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  const handleContactPress = useCallback(
    (item: LocalizedContact) => {
      const actionKind = classifyContactAction(item);
      if (actionKind === 'none') return;
      haptics.medium();
      if (actionKind === 'web') handleOpenWebsite(item.value);
      else if (actionKind === 'email') handleOpenEmail(item.value);
      else handleCall(item.value);
    },
    [handleCall, handleOpenEmail, handleOpenWebsite],
  );

  return (
    <div
      className="flex min-h-screen flex-col pb-12"
      style={{ backgroundColor: theme.colors.bgCanvas }}
    >
      <AppHeader
        title={strings.contacts.headerTitle}
        onBackPress={() => {
          if (window.history.length > 1) navigate(-1);
          else navigate('/contacts', { replace: true });
        }}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pt-4">
        <DataState error={error} offline={offline} onRetry={refresh} />

        {isPending ? (
          <div
            className="flex flex-col gap-3 rounded-3xl border p-5"
            style={{
              backgroundColor: theme.colors.bgSurface,
              borderColor: theme.colors.borderSubtle,
            }}
          >
            <Skeleton width="72%" height={22} />
            <Skeleton width="50%" height={14} />
            <Skeleton width="88%" height={14} />
          </div>
        ) : !department ? (
          <div
            className="rounded-3xl border p-6 text-center"
            style={{
              backgroundColor: theme.colors.bgSurface,
              borderColor: theme.colors.borderSubtle,
            }}
          >
            <p className="text-[15px]" style={{ color: theme.colors.textMuted }}>
              {strings.contacts.departmentNotFound}
            </p>
          </div>
        ) : (
          <>
            {/* Hero Overview */}
            <div
              className="flex flex-col gap-3 rounded-3xl border p-5"
              style={{
                backgroundColor: theme.colors.bgSurface,
                borderColor: theme.colors.borderSubtle,
              }}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: theme.colors.brand100 }}
                >
                  <Icon
                    name={department.iconName}
                    size={theme.sizes.iconLg}
                    color={theme.colors.actionPrimary}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="text-lg font-semibold" style={{ color: theme.colors.textPrimary }}>
                    {department.name}
                  </h1>
                  {department.area ? (
                    <p className="text-[12.5px]" style={{ color: theme.colors.textMuted }}>
                      {department.area}
                    </p>
                  ) : null}
                </div>
              </div>

              {department.address ? (
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0">
                    <Icon name="MapPin" size={theme.sizes.iconXs} color={theme.colors.textMuted} />
                  </span>
                  <p className="flex-1 text-[13px]" style={{ color: theme.colors.textSecondary }}>
                    {department.address}
                  </p>
                </div>
              ) : null}

              {department.hours ? (
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0">
                    <Icon name="Clock" size={theme.sizes.iconXs} color={theme.colors.textMuted} />
                  </span>
                  <p className="flex-1 text-[13px]" style={{ color: theme.colors.textSecondary }}>
                    {department.hours}
                  </p>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-2 pt-1">
                {showHeroHotline ? (
                  <button
                    type="button"
                    onClick={() => handleCall(department.hotline)}
                    aria-label={`${strings.contacts.mainHotline} ${department.hotline}`}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold tabular-nums transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: theme.colors.actionPrimary,
                      color: theme.colors.textOnPrimary,
                    }}
                  >
                    <Icon name="Phone" size={theme.sizes.iconXs} color={theme.colors.textOnPrimary} />
                    <span>{department.hotline}</span>
                  </button>
                ) : null}

                {department.website && department.website.startsWith('https://') ? (
                  <button
                    type="button"
                    onClick={() => handleOpenWebsite(department.website)}
                    aria-label={`${strings.contacts.openWebsite} ${department.name}`}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-opacity hover:opacity-85"
                    style={{
                      backgroundColor: theme.colors.bgField,
                      color: theme.colors.actionPrimary,
                    }}
                  >
                    <Icon name="Globe" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                    <span>{strings.contacts.openWebsite}</span>
                  </button>
                ) : null}

                {department.email && EMAIL_PATTERN.test(department.email) ? (
                  <button
                    type="button"
                    onClick={() => handleOpenEmail(department.email)}
                    aria-label={`${strings.contacts.emailOffice} ${department.email}`}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-opacity hover:opacity-85"
                    style={{
                      backgroundColor: theme.colors.bgField,
                      color: theme.colors.actionPrimary,
                    }}
                  >
                    <Icon name="Mail" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                    <span>{strings.contacts.emailOffice}</span>
                  </button>
                ) : null}

                {department.mapsUrl || department.geo || department.address ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleDirections({
                        mapsUrl: department.mapsUrl,
                        geo: department.geo,
                        address: department.address,
                        label: department.name,
                      })
                    }
                    aria-label={`${strings.contacts.directions} ${department.name}`}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-opacity hover:opacity-85"
                    style={{
                      backgroundColor: theme.colors.bgField,
                      color: theme.colors.actionPrimary,
                    }}
                  >
                    <Icon name="MapPin" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                    <span>{strings.contacts.directions}</span>
                  </button>
                ) : null}
              </div>
            </div>

            {/* Contacts */}
            <section className="flex flex-col gap-2.5">
              <p className="px-1 text-xs font-medium tracking-wider" style={{ color: theme.colors.textMuted }}>
                {strings.contacts.departmentContactsTitle.toUpperCase()}
              </p>

              {department.contacts.length > 0 ? (
                <div
                  className="overflow-hidden rounded-3xl border"
                  style={{
                    backgroundColor: theme.colors.bgSurface,
                    borderColor: theme.colors.borderSubtle,
                  }}
                >
                  {department.contacts.map((item, idx) => {
                    const iconName = resolveContactIcon(item.type);
                    const actionKind = classifyContactAction(item);
                    const interactive = actionKind !== 'none';
                    const displayLabel = formatContactLabelForDepartment(item.label, department.name);
                    const subtitle =
                      item.hours ||
                      item.address ||
                      (actionKind === 'phone' ? strings.contacts.tapToCall : '');
                    const valueIcon = resolveValueIcon(actionKind, item.type);
                    const canNavigate = Boolean(item.mapsUrl || item.geo || item.address);

                    const rowInner = (
                      <>
                        <div
                          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: theme.colors.brand100 }}
                        >
                          <Icon name={iconName} size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="text-base font-medium" style={{ color: theme.colors.textPrimary }}>
                            {displayLabel}
                          </p>
                          {subtitle ? (
                            <p className="text-[12.5px]" style={{ color: theme.colors.textMuted }}>
                              {subtitle}
                            </p>
                          ) : null}
                          {item.value ? (
                            <div className="flex items-center gap-1.5 pt-0.5">
                              <Icon
                                name={valueIcon}
                                size={theme.sizes.iconXs}
                                color={interactive ? theme.colors.actionPrimary : theme.colors.textMuted}
                              />
                              <span
                                className={`text-[13px] ${interactive ? 'truncate font-semibold tabular-nums' : ''}`}
                                style={{
                                  color: interactive
                                    ? theme.colors.actionPrimary
                                    : theme.colors.textSecondary,
                                }}
                              >
                                {item.value}
                              </span>
                            </div>
                          ) : null}
                        </div>
                      </>
                    );

                    return (
                      <div key={item.id}>
                        <div className="flex items-center pr-2">
                          {interactive ? (
                            <button
                              type="button"
                              onClick={() => handleContactPress(item)}
                              aria-label={`${item.label} ${item.value}`}
                              className="flex min-h-[56px] min-w-0 flex-1 cursor-pointer items-start gap-3 px-4 py-3 text-left transition-opacity hover:opacity-80"
                            >
                              {rowInner}
                            </button>
                          ) : (
                            <div className="flex min-h-[56px] min-w-0 flex-1 items-start gap-3 px-4 py-3">
                              {rowInner}
                            </div>
                          )}

                          {canNavigate ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleDirections({
                                  mapsUrl: item.mapsUrl,
                                  geo: item.geo,
                                  address: item.address,
                                  label: item.label,
                                })
                              }
                              aria-label={`${strings.contacts.directions} ${item.label}`}
                              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-80"
                              style={{ backgroundColor: theme.colors.brand100 }}
                            >
                              <Icon name="MapPin" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
                            </button>
                          ) : null}
                        </div>
                        {idx < department.contacts.length - 1 ? (
                          <div
                            className="ml-16 h-px"
                            style={{ backgroundColor: theme.colors.borderSubtle }}
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  className="rounded-3xl border p-5 text-center"
                  style={{
                    backgroundColor: theme.colors.bgSurface,
                    borderColor: theme.colors.borderSubtle,
                  }}
                >
                  <p className="text-[15px]" style={{ color: theme.colors.textMuted }}>
                    {strings.contacts.departmentEmptyContacts}
                  </p>
                </div>
              )}
            </section>

            {/* Branch Offices */}
            {branchOffices.length > 0 ? (
              <section className="flex flex-col gap-2.5">
                <p className="px-1 text-xs font-medium tracking-wider" style={{ color: theme.colors.textMuted }}>
                  {strings.contacts.departmentOfficesTitle.toUpperCase()}
                </p>
                <div className="flex flex-col gap-3">
                  {branchOffices.map((office) => (
                    <OfficeCard
                      key={office.id}
                      office={office}
                      hideCallAction={
                        isCallableNumber(office.value) &&
                        (contactPhoneDigits.has(normalizePhoneDigits(office.value)) ||
                          (showHeroHotline &&
                            normalizePhoneDigits(office.value) ===
                              normalizePhoneDigits(department.hotline)))
                      }
                      onDirections={(item) =>
                        handleDirections({
                          mapsUrl: item.mapsUrl,
                          geo: item.geo,
                          address: item.address,
                          label: item.label,
                        })
                      }
                      onCall={(item) => handleCall(item.value)}
                      onOpenWebsite={(item) => handleOpenWebsite(item.value)}
                    />
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
