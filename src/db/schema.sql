-- Справочник отделов
CREATE TABLE IF NOT EXISTS departments (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

-- Справочник должностей
CREATE TABLE IF NOT EXISTS positions (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

-- Сотрудники
CREATE TABLE IF NOT EXISTS employees (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  last_name       TEXT    NOT NULL,
  first_name      TEXT    NOT NULL,
  middle_name     TEXT,
  -- ФИО в нижнем регистре (ё → е) для поиска по кириллице
  full_name_lower TEXT    NOT NULL,
  birth_date      TEXT    NOT NULL,                 -- YYYY-MM-DD
  passport        TEXT    NOT NULL UNIQUE,          -- 10 цифр: серия (4) + номер (6)
  phone           TEXT    NOT NULL,                 -- 11 цифр: 7XXXXXXXXXX
  email           TEXT,
  address         TEXT    NOT NULL,
  department_id   INTEGER NOT NULL REFERENCES departments (id),
  position_id     INTEGER NOT NULL REFERENCES positions (id),
  salary          REAL    NOT NULL CHECK (salary >= 0),
  hire_date       TEXT    NOT NULL,                 -- YYYY-MM-DD
  is_fired        INTEGER NOT NULL DEFAULT 0 CHECK (is_fired IN (0, 1)),
  fired_date      TEXT,                             -- заполняется при увольнении
  created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT    NOT NULL DEFAULT (datetime('now')),
  CHECK ((is_fired = 0 AND fired_date IS NULL) OR (is_fired = 1 AND fired_date IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS idx_employees_department ON employees (department_id);
CREATE INDEX IF NOT EXISTS idx_employees_position   ON employees (position_id);
CREATE INDEX IF NOT EXISTS idx_employees_name       ON employees (full_name_lower);
CREATE INDEX IF NOT EXISTS idx_employees_is_fired   ON employees (is_fired);
