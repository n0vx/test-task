'use strict';

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { seedReferences } = require('./seed');

const DEFAULT_DB_PATH = path.join(__dirname, '..', '..', 'data', 'hr.db');

/**
 * Открывает базу данных и создает таблицы, если их еще нет.
 * @param {string} [file] путь к файлу БД или ':memory:'
 */
function openDb(file = process.env.DB_PATH || DEFAULT_DB_PATH) {
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }

  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  seedReferences(db);

  return db;
}

module.exports = { openDb };
