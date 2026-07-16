// Format UTC date string to a specific timezone for display
export const formatUTCtoLocal = (utcString, timezone) => {
  if (!utcString) return '';
  const date = new Date(utcString);
  if (isNaN(date.getTime())) return 'Invalid Date';
  try {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
    }).format(date);
  } catch (error) {
    console.error('Timezone formatting error:', error);
    return date.toLocaleString(); // Fallback to system locale/timezone
  }
};

// Convert ISO date string to a simple time string (e.g. 10:00 AM) in local or user timezone
export const formatTimeToLocal = (utcString, timezone) => {
  if (!utcString) return '';
  const date = new Date(utcString);
  if (isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeStyle: 'short',
      timeZone: timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
    }).format(date);
  } catch (error) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
};

// Convert ISO date string to a simple date string (e.g. Jul 15, 2026) in local or user timezone
export const formatStringToLocalDate = (utcString, timezone) => {
  if (!utcString) return '';
  const date = new Date(utcString);
  if (isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeZone: timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
    }).format(date);
  } catch (error) {
    return date.toLocaleDateString();
  }
};

// Convert local HTML input date value (datetime-local format: "YYYY-MM-DDTHH:MM") to UTC string
export const formatLocalToUTC = (localDateTimeString) => {
  if (!localDateTimeString) return '';
  const date = new Date(localDateTimeString);
  return date.toISOString();
};

// Get list of standard/popular timezone names for timezone selector
export const popularTimezones = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Kolkata',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Asia/Dubai',
  'Australia/Sydney',
];
