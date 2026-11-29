'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateEmployee, validateFire } = require('../src/validators');

const valid = () => ({
  last_name: 'Иванов',
  first_name: 'Иван',
  middle_name: 'Иванович',
  birth_date: '1990-05-20',
  passport: '45 09 123456',
  phone: '+7 (916) 123-45-67',
  email: 'ivanov@example.com',
  address: 'г. Москва, ул. Ленина, д. 1',
  department_id: 1,
  position_id: 1,
  salary: '100000',
  hire_date: '2020-01-15',
});

test('корректные данные проходят проверку и нормализуются', () => {
  const { value, errors } = validateEmployee(valid());
  assert.deepEqual(errors, {});
  assert.equal(value.passport, '4509123456');
  assert.equal(value.phone, '79161234567');
  assert.equal(value.salary, 100000);
});

test('телефон с 8 в начале приводится к 7', () => {
  const { value, errors } = validateEmployee({ ...valid(), phone: '8 916 123 45 67' });
  assert.deepEqual(errors, {});
  assert.equal(value.phone, '79161234567');
});

test('пустая форма: ошибки по всем обязательным полям', () => {
  const { errors } = validateEmployee({});
  for (const field of [
    'last_name', 'first_name', 'birth_date', 'passport', 'phone',
    'address', 'department_id', 'position_id', 'salary', 'hire_date',
  ]) {
    assert.ok(errors[field], `нет ошибки для ${field}`);
  }
  assert.equal(errors.middle_name, undefined);
  assert.equal(errors.email, undefined);
});

test('некорректные паспорт, телефон, email и зарплата', () => {
  const { errors } = validateEmployee({
    ...valid(), passport: '45 09 12', phone: '123', email: 'не-почта', salary: '-5',
  });
  assert.ok(errors.passport && errors.phone && errors.email && errors.salary);
});

test('имя не может содержать цифры', () => {
  const { errors } = validateEmployee({ ...valid(), last_name: 'Иванов2' });
  assert.ok(errors.last_name);
});

test('дата приема в будущем и дата рождения младше 16 лет отклоняются', () => {
  const nextYear = `${new Date().getFullYear() + 1}-01-01`;
  assert.ok(validateEmployee({ ...valid(), hire_date: nextYear }).errors.hire_date);
  assert.ok(validateEmployee({ ...valid(), birth_date: nextYear }).errors.birth_date);
});

test('несуществующая дата (30 февраля) отклоняется', () => {
  assert.ok(validateEmployee({ ...valid(), birth_date: '1990-02-30' }).errors.birth_date);
});

test('увольнение: дата раньше приема на работу отклоняется', () => {
  const { errors } = validateFire({ fired_date: '2019-12-31' }, { hire_date: '2020-01-15' });
  assert.ok(errors.fired_date);
});

test('увольнение: без даты берется сегодняшняя', () => {
  const { value, errors } = validateFire({}, { hire_date: '2020-01-15' });
  assert.deepEqual(errors, {});
  assert.match(value.fired_date, /^\d{4}-\d{2}-\d{2}$/);
});
