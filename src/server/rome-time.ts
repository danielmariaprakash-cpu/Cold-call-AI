export function getRomeTimeInfo(date = new Date()): {
  hour: number;
  minute: number;
  isoRome: string;
  dayOfWeek: number; // 0 = Sun, 1 = Mon ... 6 = Sat
} {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    weekday: 'short',
  });

  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const hour = Number(get('hour')) % 24;
  const minute = Number(get('minute'));
  const weekdayStr = get('weekday');
  const dayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return {
    hour,
    minute,
    isoRome: `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')} Europe/Rome`,
    dayOfWeek: dayMap[weekdayStr] ?? 1,
  };
}

export function isWithinCallingWindow(startHour = 9, endHour = 20): boolean {
  const { hour, dayOfWeek } = getRomeTimeInfo();
  // Avoid Sundays by default for Italian cold calling compliance
  if (dayOfWeek === 0) return false;
  return hour >= startHour && hour < endHour;
}
