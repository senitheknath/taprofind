import React from 'react';
import { Icon } from '@/components/ui/Icon';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import { isIsoDateString } from '@/domain/verification';
import type { LocalizedContact } from '@/hooks/useContacts';
import { useTheme } from '@/theme/useTheme';
import { isCallableNumber } from '@/utils/callNumber';
import { haptics } from '@/utils/haptics';

export interface OfficeCardProps {
  office: LocalizedContact;
  hideCallAction?: boolean;
  onDirections: (office: LocalizedContact) => void;
  onCall: (office: LocalizedContact) => void;
  onOpenWebsite: (office: LocalizedContact) => void;
}

export const OfficeCard = React.memo(function OfficeCard({
  office,
  hideCallAction = false,
  onDirections,
  onCall,
  onOpenWebsite,
}: OfficeCardProps) {
  const theme = useTheme();
  const strings = useStrings();

  const canCall = !hideCallAction && isCallableNumber(office.value);
  const canOpenWeb = office.value.startsWith('https://');
  const canNavigate = Boolean(office.mapsUrl || office.geo || office.address);
  const verifiedBadge = isIsoDateString(office.lastVerified)
    ? formatString(strings.guide.verifiedDateLabel, { date: office.lastVerified })
    : null;

  return (
    <div
      className="flex flex-col gap-3 rounded-3xl border p-4"
      style={{
        backgroundColor: theme.colors.bgSurface,
        borderColor: theme.colors.borderSubtle,
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: theme.colors.brand100 }}
        >
          <Icon name="MapPin" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
        </div>
        <div className="min-w-0 flex-1">
          <h3
            className="line-clamp-2 text-base font-semibold leading-6"
            style={{ color: theme.colors.textPrimary }}
          >
            {office.label}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {office.area ? (
              <span
                className="rounded-full px-2 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: theme.colors.brandBlueTint9,
                  color: theme.colors.actionPrimary,
                }}
              >
                {office.area}
              </span>
            ) : null}
            {verifiedBadge ? (
              <span className="text-xs" style={{ color: theme.colors.textMuted }}>
                {verifiedBadge}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 pt-0.5">
        {office.address ? (
          <div className="flex items-start gap-2">
            <span className="mt-0.5 shrink-0">
              <Icon name="MapPin" size={theme.sizes.iconXs} color={theme.colors.textMuted} />
            </span>
            <p className="flex-1 text-[12.5px] leading-5" style={{ color: theme.colors.textSecondary }}>
              {office.address}
            </p>
          </div>
        ) : null}
        <div className="flex items-start gap-2">
          <span className="mt-0.5 shrink-0">
            <Icon name="Clock" size={theme.sizes.iconXs} color={theme.colors.textMuted} />
          </span>
          <p
            className="flex-1 text-[12.5px] leading-5"
            style={{ color: office.hours ? theme.colors.textSecondary : theme.colors.textMuted }}
          >
            {office.hours || strings.contacts.hoursUnavailable}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-0.5">
        {canNavigate ? (
          <button
            type="button"
            onClick={() => {
              haptics.medium();
              onDirections(office);
            }}
            aria-label={`${strings.contacts.directions} ${office.label}`}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-opacity hover:opacity-90"
            style={{
              backgroundColor: theme.colors.actionPrimary,
              color: theme.colors.textOnPrimary,
            }}
          >
            <Icon name="ExternalLink" size={theme.sizes.iconXs} color={theme.colors.textOnPrimary} />
            <span>{strings.contacts.directions}</span>
          </button>
        ) : null}

        {canCall ? (
          <button
            type="button"
            onClick={() => {
              haptics.medium();
              onCall(office);
            }}
            aria-label={`${strings.contacts.callOffice} ${office.label} ${office.value}`}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold tabular-nums transition-opacity hover:opacity-85"
            style={{
              backgroundColor: theme.colors.bgField,
              color: theme.colors.actionPrimary,
            }}
          >
            <Icon name="Phone" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
            <span>{office.value}</span>
          </button>
        ) : null}

        {canOpenWeb ? (
          <button
            type="button"
            onClick={() => {
              haptics.medium();
              onOpenWebsite(office);
            }}
            aria-label={`${strings.contacts.openWebsite} ${office.label}`}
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
      </div>
    </div>
  );
});
