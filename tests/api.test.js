'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db/connection');
const { seedDemo } = require('../src/db/demo-data');
const { createApp } = require('../server');

let server;
let base;

test.before(async () => {
  const db = openDb(':memory:');
  seedDemo(db);
  server = createApp(db).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());

async function call(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

const newEmployee = (overrides = {}) => ({
  last_name: 'Тестов',
  first_name: 'Тест',
  middle_name: 'Тестович',
  birth_date: '1992-02-02',
  passport: '60 01 654321',
  phone: '+7 (999) 000-11-22',
  email: 'test@example.com',
  address: 'г. Москва, ул. Тестовая, д. 1',
  department_id: 1,
  position_id: 1,
  salary: 90000,
  hire_date: '2024-02-01',
  ...overrides,
});

test('справочники отделов и должностей заполнены', async () => {
  const deps = await call('GET', '/api/departments');
  const poss = await call('GET', '/api/positions');
  assert.equal(deps.status, 200);
  assert.ok(deps.data.length > 0 && poss.data.length > 0);
});

test('список содержит всех сотрудников, в том числе уволенных', async () => {
  const { data } = await call('GET', '/api/employees');
  assert.equal(data.length, 12);
  assert.ok(data.some((e) => e.is_fired));
});

test('фильтры по отделу, должности и статусу', async () => {
  const deps = (await call('GET', '/api/departments')).data;
  const it = deps.find((d) => d.name === 'IT-отдел');

  const byDepartment = (await call('GET', `/api/employees?department_id=${it.id}`)).data;
  assert.ok(byDepartment.length >= 2);
  assert.ok(byDepartment.every((e) => e.department === 'IT-отдел'));

  const poss = (await call('GET', '/api/positions')).data;
  const programmer = poss.find((p) => p.name === 'Программист');
  const byPosition = (await call('GET', `/api/employees?position_id=${programmer.id}`)).data;
  assert.ok(byPosition.length >= 1 && byPosition.every((e) => e.position === 'Программист'));

  const fired = (await call('GET', '/api/employees?status=fired')).data;
  assert.ok(fired.length >= 1 && fired.every((e) => e.is_fired));
  const active = (await call('GET', '/api/employees?status=active')).data;
  assert.ok(active.every((e) => !e.is_fired));
});

test('поиск по ФИО: регистр, «ё» и порядок слов не важны', async () => {
  const byPart = (await call('GET', '/api/employees?search=ПЕТРОВА')).data;
  assert.deepEqual(byPart.map((e) => e.last_name), ['Петрова']);

  const byYo = (await call('GET', '/api/employees?search=елкина')).data;
  assert.deepEqual(byYo.map((e) => e.last_name), ['Ёлкина']);

  const reordered = (await call('GET', '/api/employees?search=анна петрова')).data;
  assert.equal(reordered.length, 1);

  const none = (await call('GET', '/api/employees?search=несуществующий')).data;
  assert.deepEqual(none, []);
});

test('символы % и _ в поиске не работают как шаблоны', async () => {
  const { data } = await call('GET', '/api/employees?search=%25');
  assert.deepEqual(data, []);
});

test('создание сотрудника', async () => {
  const { status, data } = await call('POST', '/api/employees', newEmployee());
  assert.equal(status, 201);
  assert.equal(data.full_name, 'Тестов Тест Тестович');
  assert.equal(data.passport, '6001654321');
  assert.equal(data.phone, '79990001122');
  assert.equal(data.is_fired, false);
});

test('создание: ошибки валидации возвращают 422 с полями', async () => {
  const { status, data } = await call('POST', '/api/employees', newEmployee({ passport: '123', salary: 0 }));
  assert.equal(status, 422);
  assert.ok(data.fields.passport && data.fields.salary);
});

test('создание: дубль паспорта возвращает 409', async () => {
  const { status, data } = await call('POST', '/api/employees', newEmployee({ last_name: 'Другой' }));
  assert.equal(status, 409);
  assert.ok(data.fields.passport);
});

test('создание: несуществующий отдел отклоняется', async () => {
  const { status, data } = await call('POST', '/api/employees', newEmployee({ passport: '60 02 000000', department_id: 9999 }));
  assert.equal(status, 422);
  assert.ok(data.fields.department_id);
});

test('редактирование сотрудника', async () => {
  const created = (await call('POST', '/api/employees', newEmployee({ passport: '60 03 111111' }))).data;
  const { status, data } = await call('PUT', `/api/employees/${created.id}`, newEmployee({
    passport: '60 03 111111', salary: 120000, last_name: 'Измененов',
  }));
  assert.equal(status, 200);
  assert.equal(data.salary, 120000);
  assert.equal(data.last_name, 'Измененов');

  const found = (await call('GET', '/api/employees?search=измененов')).data;
  assert.equal(found.length, 1, 'поиск должен видеть новую фамилию');
});

test('редактирование несуществующего сотрудника: 404', async () => {
  const { status } = await call('PUT', '/api/employees/99999', newEmployee());
  assert.equal(status, 404);
});

test('увольнение: сотрудник остается в таблице с меткой, редактирование запрещено', async () => {
  const created = (await call('POST', '/api/employees', newEmployee({ passport: '60 04 222222' }))).data;
  const total = (await call('GET', '/api/employees')).data.length;

  const fired = await call('POST', `/api/employees/${created.id}/fire`, { fired_date: '2025-06-30' });
  assert.equal(fired.status, 200);
  assert.equal(fired.data.is_fired, true);
  assert.equal(fired.data.fired_date, '2025-06-30');

  const after = (await call('GET', '/api/employees')).data;
  assert.equal(after.length, total, 'строка не должна пропасть из таблицы');
  assert.equal(after.find((e) => e.id === created.id).is_fired, true);

  const edit = await call('PUT', `/api/employees/${created.id}`, newEmployee({ passport: '60 04 222222', salary: 1 }));
  assert.equal(edit.status, 409);
  const unchanged = (await call('GET', `/api/employees/${created.id}`)).data;
  assert.equal(unchanged.salary, 90000);

  const again = await call('POST', `/api/employees/${created.id}/fire`, {});
  assert.equal(again.status, 409);
});

test('увольнение: дата раньше приема на работу отклоняется', async () => {
  const created = (await call('POST', '/api/employees', newEmployee({ passport: '60 05 333333' }))).data;
  const { status, data } = await call('POST', `/api/employees/${created.id}/fire`, { fired_date: '2000-01-01' });
  assert.equal(status, 422);
  assert.ok(data.fields.fired_date);
});

test('некорректный JSON и неизвестный маршрут', async () => {
  const bad = await fetch(`${base}/api/employees`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops',
  });
  assert.equal(bad.status, 400);

  const unknown = await call('GET', '/api/nothing');
  assert.equal(unknown.status, 404);
});
