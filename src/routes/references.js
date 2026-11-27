'use strict';

const { Router } = require('express');

/** Справочники: отделы и должности (для фильтров и форм). */
function referencesRouter(db) {
  const router = Router();

  router.get('/departments', (req, res) => {
    res.json(db.prepare('SELECT id, name FROM departments ORDER BY name').all());
  });

  router.get('/positions', (req, res) => {
    res.json(db.prepare('SELECT id, name FROM positions ORDER BY name').all());
  });

  return router;
}

module.exports = referencesRouter;
