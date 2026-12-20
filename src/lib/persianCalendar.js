const PERSIAN_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];

const PERSIAN_WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
const PERSIAN_WEEKDAYS_FULL = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

function getPersianDateParts(date) {
  const fmt = new Intl.DateTimeFormat('en-u-ca-persian', {
    year: 'numeric', month: 'numeric', day: 'numeric'
  });
  const parts = fmt.formatToParts(date);
  return {
    year: parseInt(parts.find(p => p.type === 'year').value),
    month: parseInt(parts.find(p => p.type === 'month').value),
    day: parseInt(parts.find(p => p.type === 'day').value)
  };
}

function getPersianWeekdayIndex(date) {
  return (date.getDay() + 1) % 7;
}

function isPersianLeapYear(year) {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178,
  ];
  let jp = breaks[0];
  let jump = 0;
  let n = 0;
  for (let i = 1; i < breaks.length; i++) {
    const jm = breaks[i];
    jump = jm - jp;
    if (year < jm) break;
    jp = jm;
  }
  n = year - jp;
  if (jump - n < 6) n = n - jump + ((jump + 4) / 6 | 0) * 6;
  const leap = ((n + 1) % 33) % 4;
  return leap === 1 || (jump === 33 && n + 1 === 33);
}

function getPersianMonthLength(year, month) {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isPersianLeapYear(year) ? 30 : 29;
}

function persianToGregorian(year, month, day) {
  const approx = new Date(year + 621, 2, 21);
  approx.setDate(approx.getDate() + (month - 1) * 30 + (day - 1));

  let testDate = new Date(approx);
  testDate.setDate(testDate.getDate() - 15);

  for (let i = 0; i < 60; i++) {
    const parts = getPersianDateParts(testDate);
    if (parts.year === year && parts.month === month && parts.day === day) {
      return testDate;
    }
    testDate.setDate(testDate.getDate() + 1);
  }
  return approx;
}

export function getTodayPersian() {
  return getPersianDateParts(new Date());
}

export function buildMonthGrid(year, month) {
  const today = new Date();
  const todayParts = getPersianDateParts(today);

  const firstGregorian = persianToGregorian(year, month, 1);
  const firstWeekday = getPersianWeekdayIndex(firstGregorian);
  const monthLength = getPersianMonthLength(year, month);

  const grid = [];
  for (let i = 0; i < firstWeekday; i++) {
    grid.push(null);
  }

  let currentDate = new Date(firstGregorian);
  for (let day = 1; day <= monthLength; day++) {
    grid.push({
      day,
      date: new Date(currentDate),
      isToday: todayParts.year === year && todayParts.month === month && todayParts.day === day,
    });
    currentDate.setDate(currentDate.getDate() + 1);
  }

  while (grid.length % 7 !== 0) {
    grid.push(null);
  }

  return grid;
}

export function formatPersianMonthYear(year, month) {
  const faYear = String(year).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[digit]);
  return `${PERSIAN_MONTHS[month - 1]} ${faYear}`;
}

export { PERSIAN_MONTHS, PERSIAN_WEEKDAYS_SHORT, PERSIAN_WEEKDAYS_FULL, getPersianDateParts };