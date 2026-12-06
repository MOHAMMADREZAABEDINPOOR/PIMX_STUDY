import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  gregorianToJalali,
  isJalaliLeapYear,
  jalaliMonthLength,
  jalaliToGregorian,
  jalaliWeekdaySaturdayFirst,
} from './jalali';

test('Jalali <-> Gregorian conversions and leap years stay accurate', () => {
  assert.deepEqual(gregorianToJalali(2025, 3, 21), { jy: 1404, jm: 1, jd: 1 });
  assert.deepEqual(gregorianToJalali(2026, 3, 21), { jy: 1405, jm: 1, jd: 1 });
  assert.deepEqual(jalaliToGregorian(1405, 1, 1), { gy: 2026, gm: 3, gd: 21 });
  assert.equal(jalaliWeekdaySaturdayFirst(1405, 1, 1), 0); // Saturday
  assert.equal(isJalaliLeapYear(1403), true);
  assert.equal(isJalaliLeapYear(1404), false);
  assert.equal(jalaliMonthLength(1403, 12), 30);
  assert.equal(jalaliMonthLength(1404, 12), 29);

  // Round-trip check across Dec 2026
  const jDec = gregorianToJalali(2026, 12, 3);
  assert.deepEqual(jalaliToGregorian(jDec.jy, jDec.jm, jDec.jd), { gy: 2026, gm: 12, gd: 3 });
});
