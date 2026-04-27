import { EthDateTime } from 'ethiopian-calendar-date-converter';

// lib/ethio-calendar.ts
// =========================================
// Ethiopian Academic Year UI Utilities
// Smart UI helpers for professional year management using ethiopian-calendar-date-converter
// =========================================

/**
 * Get current Ethiopian year from current Gregorian date
 */
export function getCurrentEthiopianYear(): number {
  const now = new Date();
  const ethDate = EthDateTime.fromEuropeanDate(now);
  return ethDate.year;
}

/**
 * Get current Gregorian academic year (the year academic year starts)
 * E.g., for 2025/2026 academic year, returns 2025
 */
export function getCurrentAcademicYearStart(): number {
  const now = new Date();
  const month = now.getMonth(); // 0-11
  const year = now.getFullYear();
  // Ethiopian academic year typically starts in September (Meskerem).
  // In JS, January is 0, so September is 8.
  return month >= 8 ? year : year - 1;
}
    
/**
 * Convert Gregorian year to Ethiopian year
 * (Gets the Ethiopian year corresponding to September of the given Gregorian year)
 */
export function gregorianToEthiopian(gregorianYear: number): number {
  if (!gregorianYear || isNaN(gregorianYear)) return 0;
  try {
    // Academic year start is typically September. We can use Sept 15 as a safe date in the middle of Meskerem.
    const septDate = new Date();
    septDate.setFullYear(gregorianYear, 8, 15); // Sep 15
    const ethDate = EthDateTime.fromEuropeanDate(septDate);
    return ethDate.year;
  } catch (err) {
    // Fallback for partial inputs (e.g. typing "202") to avoid UI crashes
    return gregorianYear - 7;
  }
}

/**
 * Convert Ethiopian year to Gregorian year
 * (Gets the Gregorian year corresponding to Meskerem 1 of the given Ethiopian year)
 */
export function ethiopianToGregorian(ethioYear: number): number {
  if (!ethioYear || isNaN(ethioYear)) return 0;
  try {
    const ethDate = new EthDateTime(ethioYear, 1, 1); // Meskerem 1
    return ethDate.toEuropeanDate().getFullYear();
  } catch (err) {
    // Fallback for partial inputs
    return ethioYear + 7;
  }
}

/**
 * Get valid academic years for input
 * Returns object with min/max years for validation
 */
export function getValidAcademicYearRange(): {
  minYear: number;
  maxYear: number;
  minLabel: string;
  maxLabel: string;
} {
  const current = getCurrentAcademicYearStart();
  const min = current - 5;
  const max = current + 2;
  
  return {
    minYear: min,
    maxYear: max,
    minLabel: `${min}/${min + 1}`,
    maxLabel: `${max}/${max + 1}`,
  };
}

/**
 * Validate if a year is within allowed range
 */
export function isValidAcademicYearStart(year: number): boolean {
  const { minYear, maxYear } = getValidAcademicYearRange();
  return year >= minYear && year <= maxYear;
}

/**
 * Get validation error message if invalid
 */
export function getAcademicYearValidationError(year: number): string | null {
  const { minYear, maxYear, minLabel, maxLabel } = getValidAcademicYearRange();
  
  if (year < minYear) {
    return `Year too far in the past. Minimum is ${minLabel}`;
  }
  if (year > maxYear) {
    return `Year too far in the future. Maximum is ${maxLabel}`;
  }
  return null;
}

/**
 * Build academic year label from start year
 * Example: 2025 → "2025/2026"
 */
export function buildAcademicYearLabel(startYear: number): string {
  if (!Number.isInteger(startYear)) {
    throw new Error('Year must be an integer');
  }
  return `${startYear}/${startYear + 1}`;
}

/**
 * Parse academic year label
 * Returns { startYear, endYear } or null if invalid
 */
export function parseAcademicYearLabel(label: string): { startYear: number; endYear: number } | null {
  const trimmed = label.trim();
  if (!/^\d{4}\/\d{4}$/.test(trimmed)) return null;
  
  const [startStr, endStr] = trimmed.split('/');
  const start = parseInt(startStr, 10);
  const end = parseInt(endStr, 10);
  
  if (end !== start + 1) return null;
  return { startYear: start, endYear: end };
}

/**
 * Format year to Ethiopian display
 * Example: 2025 → "2018 E.C."
 */
export function toEthiopianLabel(gregorianYear: number): string {
  const ethio = gregorianToEthiopian(gregorianYear);
  return `${ethio} E.C.`;
}

/**
 * Format full label with both calendars
 * Example: "2025/2026" → "2025/2026 (2018 / 2019 E.C.)"
 */
export function formatFullAcademicLabel(startYear: number): string {
  const label = buildAcademicYearLabel(startYear);
  const ethioStart = gregorianToEthiopian(startYear);
  const ethioEnd = gregorianToEthiopian(startYear + 1);
  return `${label} (${ethioStart} / ${ethioEnd} E.C.)`;
}

/**
 * Get dropdown suggestions for academic years
 * Includes Ethiopian display for each option
 */
export function getAcademicYearSuggestions(): Array<{
  value: string;
  label: string;
  ethioLabel: string;
  isCurrent: boolean;
  isPast: boolean;
}> {
  const current = getCurrentAcademicYearStart();
  const { minYear, maxYear } = getValidAcademicYearRange();
  
  const suggestions: Array<{
    value: string;
    label: string;
    ethioLabel: string;
    isCurrent: boolean;
    isPast: boolean;
  }> = [];
  
  for (let year = maxYear; year >= minYear; year--) {
    suggestions.push({
      value: buildAcademicYearLabel(year),
      label: buildAcademicYearLabel(year),
      ethioLabel: toEthiopianLabel(year),
      isCurrent: year === current,
      isPast: year < current,
    });
  }
  
  return suggestions;
}

/**
 * Format date for inputs
 */
export function formatDateForInput(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toISOString().split('T')[0];
}