'use strict';

const path = require('path');
const express = require('express');
const { openDb } = require('./src/db/connection');
const referencesRouter = require('./src/routes/references');
const employeesRouter = require('./src/routes/employees');

function createApp(db) {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api', referencesRouter(db));
  app.use('/api/employees', employeesRouter(db));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Маршрут не найден' }));

  app.use(express.static(path.join(__dirname, 'public')));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Некорректный JSON в теле запроса' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  });

  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  createApp(openDb()).listen(port, () => {
    console.log(`Учет сотрудников: http://localhost:${port}`);
  });
}

module.exports = { createApp };
