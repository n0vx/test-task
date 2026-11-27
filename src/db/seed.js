'use strict';

const DEPARTMENTS = [
  'Администрация',
  'Бухгалтерия',
  'IT-отдел',
  'Отдел кадров',
  'Отдел продаж',
  'Маркетинг',
  'Юридический отдел',
  'Производство',
  'Склад и логистика',
];

const POSITIONS = [
  'Директор',
  'Руководитель отдела',
  'Главный бухгалтер',
  'Бухгалтер',
  'HR-менеджер',
  'Программист',
  'Тестировщик',
  'Системный администратор',
  'Менеджер по продажам',
  'Маркетолог',
  'Юрист',
  'Инженер',
  'Логист',
  'Кладовщик',
];

/** Заполняет справочники отделов и должностей (повторный запуск ничего не дублирует). */
function seedReferences(db) {
  const insertDepartment = db.prepare('INSERT OR IGNORE INTO departments (name) VALUES (?)');
  const insertPosition = db.prepare('INSERT OR IGNORE INTO positions (name) VALUES (?)');

  db.transaction(() => {
    DEPARTMENTS.forEach((name) => insertDepartment.run(name));
    POSITIONS.forEach((name) => insertPosition.run(name));
  })();
}

module.exports = { seedReferences, DEPARTMENTS, POSITIONS };
