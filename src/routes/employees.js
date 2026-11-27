'use strict';

const { Router } = require('express');
const { createEmployeesRepo } = require('../db/employees.repo');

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

  return router;
}

module.exports = employeesRouter;
