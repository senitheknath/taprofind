import {
  isValidIsoDuration,
  isoDurationToMinutes,
  parseDurationSingle,
} from './parsers';
import type { GuideStep } from './schemas/guide';

export const STEP_DURATION_UNITS = ['minutes', 'hours', 'days'] as const;
type StepDurationUnit = (typeof STEP_DURATION_UNITS)[number];
export type StepDuration = NonNullable<GuideStep['duration']>;

export interface StepDurationFields {
  min: string;
  max: string;
  unit: StepDurationUnit;
}

export const EMPTY_STEP_DURATION: StepDurationFields = {
  min: '',
  max: '',
  unit: 'minutes',
};

export function getStepDurationFields(
  duration: StepDuration | null,
): StepDurationFields | null {
  if (!duration) return EMPTY_STEP_DURATION;

  const endpoints = [duration.min, duration.max];
  // Calendar months and years cannot be converted exactly to fixed-length units.
  if (
    endpoints.some(
      (value) => !isValidIsoDuration(value) || /^P\d+[YM]/.test(value),
    )
  ) {
    return null;
  }
  const min = isoDurationToMinutes(duration.min);
  const max = isoDurationToMinutes(duration.max);
  if (
    min === null ||
    max === null ||
    !Number.isSafeInteger(min) ||
    !Number.isSafeInteger(max)
  ) {
    return null;
  }

  let unit: StepDurationUnit = 'minutes';
  let divisor = 1;
  if (
    endpoints.some((value) => /[WD]/.test(value)) &&
    min % 1440 === 0 &&
    max % 1440 === 0
  ) {
    unit = 'days';
    divisor = 1440;
  } else if (
    endpoints.some((value) => /[WDH]/.test(value)) &&
    min % 3 === 0 &&
    max % 3 === 0
  ) {
    unit = 'hours';
    divisor = 60;
  }

  return {
    min: String(min / divisor),
    max: min === max ? '' : String(max / divisor),
    unit,
  };
}

// Null clears the field. Undefined keeps the saved value while an invalid edit is corrected.
export function parseStepDurationFields({
  min,
  max,
  unit,
}: StepDurationFields): StepDuration | null | undefined {
  if (!min && !max) return null;
  const minimum = parseDurationSingle(min + ' ' + unit);
  const maximum = max ? parseDurationSingle(max + ' ' + unit) : minimum;
  if (
    !minimum ||
    !maximum ||
    !isValidIsoDuration(minimum) ||
    !isValidIsoDuration(maximum) ||
    (max && Number(min) > Number(max))
  ) {
    return undefined;
  }
  return { min: minimum, max: maximum };
}
