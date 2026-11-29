'use strict';

const { Router } = require('express');
const { createEmployeesRepo } = require('../db/employees.repo');
const { validateEmployee } = require('../validators');
const { validateFire } = require('../validators');

/** Приводит параметр пути/запроса к положительному целому или null. */
function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function employeesRouter(db) {
  const router = Router();
  const repo = createEmployeesRepo(db);

  router.get('/', (req, res) => {
    res.json(
      repo.list({
        departmentId: parseId(req.query.department_id),
        positionId: parseId(req.query.position_id),
        search: typeof req.query.search === 'string' ? req.query.search : '',
        status: req.query.status,
      }),
    );
  });

  router.get('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const employee = id && repo.get(id);
    if (!employee) return res.status(404).json({ error: 'Сотрудник не найден' });
    return res.json(employee);
  });

  /** Проверка данных из тела запроса; при ошибках сама отвечает 422 и возвращает null. */
  function parseBody(req, res) {
    const { value, errors } = validateEmployee(req.body);
    if (!Object.keys(errors).length) {
      if (!repo.departmentExists(value.department_id)) errors.department_id = 'Отдел не найден';
      if (!repo.positionExists(value.position_id)) errors.position_id = 'Должность не найдена';
    }
    if (Object.keys(errors).length) {
      res.status(422).json({ error: 'Проверьте правильность заполнения формы', fields: errors });
      return null;
    }
    return value;
  }

  function respondSaveError(err, res) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        error: 'Сотрудник с такими паспортными данными уже есть в базе',
        fields: { passport: 'Такой паспорт уже зарегистрирован' },
      });
    }
    throw err;
  }

  router.post('/', (req, res) => {
    const value = parseBody(req, res);
    if (!value) return undefined;
    try {
      return res.status(201).json(repo.create(value));
    } catch (err) {
      return respondSaveError(err, res);
    }
  });

  router.put('/:id', (req, res) => {
    const id = parseId(req.params.id);
    const current = id && repo.get(id);
    if (!current) return res.status(404).json({ error: 'Сотрудник не найден' });
    if (current.is_fired) {
      return res.status(409).json({ error: 'Сотрудник уволен — редактирование запрещено' });
    }

    const value = parseBody(req, res);
    if (!value) return undefined;
    try {
      return res.json(repo.update(id, value));
    } catch (err) {
      return respondSaveError(err, res);
    }
  });

  router.post('/:id/fire', (req, res) => {
    const id = parseId(req.params.id);
    const current = id && repo.get(id);
    if (!current) return res.status(404).json({ error: 'Сотрудник не найден' });
    if (current.is_fired) return res.status(409).json({ error: 'Сотрудник уже уволен' });

    const { value, errors } = validateFire(req.body, current);
    if (Object.keys(errors).length) {
      return res.status(422).json({ error: 'Проверьте дату увольнения', fields: errors });
    }
    return res.json(repo.fire(id, value.fired_date));
  });

  return router;
}

module.exports = employeesRouter;
