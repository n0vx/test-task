'use strict';

const NAME_RE = /^\p{L}[\p{L}'’-]*(?: \p{L}[\p{L}'’-]*)*$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_WORK_AGE = 16;
const MAX_SALARY = 10000000;

const pad = (n) => String(n).padStart(2, '0');

/** Сегодняшняя дата по локальному времени сервера в формате YYYY-MM-DD. */
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function addYears(iso, years) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y + years, m - 1, d)).toISOString().slice(0, 10);
}

/** Обрезает края и схлопывает повторные пробелы. */
function clean(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

const NAME_FIELDS = [
  { key: 'last_name', required: 'Укажите фамилию', optional: false },
  { key: 'first_name', required: 'Укажите имя', optional: false },
  { key: 'middle_name', required: '', optional: true },
];

/**
 * Проверяет данные сотрудника и приводит их к виду для хранения.
 * @returns {{ value: object, errors: Record<string, string> }}
 */
function validateEmployee(body = {}) {
  const errors = {};
  const value = {};
  const today = todayIso();

  for (const { key, required, optional } of NAME_FIELDS) {
    const text = clean(body[key]);
    if (!text) {
      if (!optional) errors[key] = required;
      value[key] = null;
    } else if (text.length > 50) {
      errors[key] = 'Не более 50 символов';
    } else if (!NAME_RE.test(text)) {
      errors[key] = 'Допустимы только буквы, дефис и апостроф';
    } else {
      value[key] = text;
    }
  }

  const birth = clean(body.birth_date);
  if (!isIsoDate(birth) || birth < '1900-01-01') {
    errors.birth_date = 'Укажите корректную дату рождения';
  } else if (birth > addYears(today, -MIN_WORK_AGE)) {
    errors.birth_date = `Сотруднику должно быть не менее ${MIN_WORK_AGE} лет`;
  } else {
    value.birth_date = birth;
  }

  const hire = clean(body.hire_date);
  if (!isIsoDate(hire)) {
    errors.hire_date = 'Укажите корректную дату приема на работу';
  } else if (hire > today) {
    errors.hire_date = 'Дата приема не может быть в будущем';
  } else if (value.birth_date && hire < addYears(value.birth_date, MIN_WORK_AGE)) {
    errors.hire_date = `На момент приема сотруднику должно быть не менее ${MIN_WORK_AGE} лет`;
  } else {
    value.hire_date = hire;
  }

  const passport = String(body.passport ?? '').replace(/\D/g, '');
  if (passport.length !== 10) {
    errors.passport = 'Паспорт: серия (4 цифры) и номер (6 цифр)';
  } else {
    value.passport = passport;
  }

  let phone = String(body.phone ?? '').replace(/\D/g, '');
  if (phone.length === 11 && phone[0] === '8') phone = `7${phone.slice(1)}`;
  if (phone.length === 10) phone = `7${phone}`;
  if (!/^7\d{10}$/.test(phone)) {
    errors.phone = 'Введите телефон в формате +7 (900) 123-45-67';
  } else {
    value.phone = phone;
  }

  const email = clean(body.email);
  if (email && (email.length > 100 || !EMAIL_RE.test(email))) {
    errors.email = 'Введите корректный email';
  } else {
    value.email = email || null;
  }

  const address = clean(body.address);
  if (address.length < 5 || address.length > 255) {
    errors.address = 'Укажите адрес проживания (от 5 до 255 символов)';
  } else {
    value.address = address;
  }

  const departmentId = Number(body.department_id);
  if (!Number.isInteger(departmentId) || departmentId <= 0) {
    errors.department_id = 'Выберите отдел';
  } else {
    value.department_id = departmentId;
  }

  const positionId = Number(body.position_id);
  if (!Number.isInteger(positionId) || positionId <= 0) {
    errors.position_id = 'Выберите должность';
  } else {
    value.position_id = positionId;
  }

  const salary = Number(String(body.salary ?? '').replace(',', '.'));
  if (!Number.isFinite(salary) || salary <= 0 || salary > MAX_SALARY) {
    errors.salary = 'Укажите зарплату: число больше 0 и не более 10 000 000';
  } else {
    value.salary = Math.round(salary * 100) / 100;
  }

  return { value, errors };
}

/**
 * Проверяет дату увольнения (по умолчанию — сегодня).
 * Дата не может быть раньше приема на работу или в будущем.
 */
function validateFire(body = {}, employee) {
  const errors = {};
  const today = todayIso();
  const firedDate = clean(body.fired_date) || today;

  if (!isIsoDate(firedDate)) {
    errors.fired_date = 'Укажите корректную дату увольнения';
  } else if (firedDate > today) {
    errors.fired_date = 'Дата увольнения не может быть в будущем';
  } else if (firedDate < employee.hire_date) {
    errors.fired_date = 'Дата увольнения не может быть раньше даты приема на работу';
  }

  return { value: { fired_date: firedDate }, errors };
}

module.exports = {
  validateEmployee,
  validateFire,
};
