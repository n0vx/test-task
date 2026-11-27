'use strict';

const { openDb } = require('./connection');
const { normalizeSearch } = require('./employees.repo');

// Вымышленные данные для демонстрации.
// Поля: фамилия, имя, отчество, дата рождения, паспорт, телефон, email, адрес, отдел, должность, зарплата, дата приема, дата увольнения
const DEMO_EMPLOYEES = [
  ['Иванов', 'Иван', 'Иванович', '1985-03-12', '4509123456', '79161234567', 'ivanov@example.com', 'г. Москва, ул. Ленина, д. 10, кв. 25', 'Бухгалтерия', 'Главный бухгалтер', 120000, '2015-04-01', null],
  ['Петрова', 'Анна', 'Сергеевна', '1990-07-25', '4510234567', '79031234568', 'petrova@example.com', 'г. Москва, ул. Тверская, д. 7, кв. 112', 'IT-отдел', 'Программист', 150000, '2019-09-02', null],
  ['Сидоров', 'Алексей', 'Петрович', '1988-11-03', '4511345678', '79261234569', 'sidorov@example.com', 'г. Москва, пр-т Мира, д. 33, кв. 8', 'Отдел продаж', 'Менеджер по продажам', 95000, '2017-02-13', null],
  ['Кузнецова', 'Мария', 'Викторовна', '1993-01-18', '4512456789', '79851234570', 'kuznetsova@example.com', 'г. Москва, ул. Арбат, д. 21, кв. 40', 'Отдел кадров', 'HR-менеджер', 90000, '2020-06-15', null],
  ['Смирнов', 'Дмитрий', 'Андреевич', '1982-09-30', '4513567890', '79091234571', 'smirnov@example.com', 'г. Химки, ул. Молодежная, д. 5, кв. 17', 'IT-отдел', 'Руководитель отдела', 210000, '2012-03-19', null],
  ['Попова', 'Елена', 'Николаевна', '1995-05-14', '4514678901', '79171234572', 'popova@example.com', 'г. Москва, ул. Садовая, д. 14, кв. 63', 'Маркетинг', 'Маркетолог', 85000, '2021-10-04', null],
  ['Васильев', 'Николай', 'Олегович', '1979-12-08', '4515789012', '79221234573', null, 'г. Балашиха, ул. Советская, д. 2, кв. 9', 'Склад и логистика', 'Логист', 75000, '2016-08-22', null],
  ['Соколова', 'Ольга', 'Дмитриевна', '1991-04-02', '4516890123', '79631234574', 'sokolova@example.com', 'г. Москва, ул. Пушкина, д. 19, кв. 31', 'Юридический отдел', 'Юрист', 110000, '2018-11-12', null],
  ['Михайлов', 'Павел', 'Игоревич', '1987-06-21', '4517901234', '79991234575', 'mikhailov@example.com', 'г. Москва, ул. Гагарина, д. 8, кв. 54', 'IT-отдел', 'Тестировщик', 100000, '2020-02-03', '2026-08-31'],
  ['Федорова', 'Татьяна', 'Александровна', '1984-02-27', '4518012345', '79051234576', null, 'г. Мытищи, ул. Лесная, д. 11, кв. 76', 'Бухгалтерия', 'Бухгалтер', 80000, '2014-05-26', '2026-03-31'],
  ['Егоров', 'Артем', 'Валерьевич', '1998-10-16', '4519112233', '79161234577', 'egorov@example.com', 'г. Москва, ул. Новая, д. 3, кв. 12', 'Производство', 'Инженер', 92000, '2023-01-09', null],
  ['Ёлкина', 'Дарья', 'Романовна', '1996-08-09', '4520223344', '79271234578', 'elkina@example.com', 'г. Москва, ул. Первомайская, д. 27, кв. 90', 'Отдел продаж', 'Менеджер по продажам', 98000, '2022-07-18', null],
];

/** Добавляет демонстрационных сотрудников, если таблица пуста. Возвращает число добавленных. */
function seedDemo(db) {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM employees').get();
  if (count > 0) return 0;

  const findDepartment = db.prepare('SELECT id FROM departments WHERE name = ?');
  const findPosition = db.prepare('SELECT id FROM positions WHERE name = ?');
  const insert = db.prepare(`
    INSERT INTO employees (
      last_name, first_name, middle_name, full_name_lower, birth_date, passport, phone, email,
      address, department_id, position_id, salary, hire_date, is_fired, fired_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  db.transaction(() => {
    for (const row of DEMO_EMPLOYEES) {
      const [last, first, middle, birth, passport, phone, email, address, department, position, salary, hired, fired] = row;
      insert.run(
        last, first, middle, normalizeSearch(`${last} ${first} ${middle}`), birth, passport, phone, email,
        address, findDepartment.get(department).id, findPosition.get(position).id, salary, hired,
        fired ? 1 : 0, fired,
      );
    }
  })();

  return DEMO_EMPLOYEES.length;
}

module.exports = { seedDemo };

if (require.main === module) {
  const added = seedDemo(openDb());
  console.log(added ? `Добавлено демонстрационных сотрудников: ${added}` : 'В таблице уже есть сотрудники — демо-данные не добавлены');
}
