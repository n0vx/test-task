'use strict';

const SELECT_EMPLOYEES = `
  SELECT e.id, e.last_name, e.first_name, e.middle_name,
         e.birth_date, e.passport, e.phone, e.email, e.address,
         e.department_id, d.name AS department,
         e.position_id,   p.name AS position,
         e.salary, e.hire_date, e.is_fired, e.fired_date
    FROM employees e
    JOIN departments d ON d.id = e.department_id
    JOIN positions   p ON p.id = e.position_id`;

/** Нижний регистр, «ё» → «е», без лишних пробелов: так ФИО хранится для поиска. */
function normalizeSearch(text) {
  return String(text).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
}

function escapeLike(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

function toDto(row) {
  return {
    ...row,
    full_name: [row.last_name, row.first_name, row.middle_name].filter(Boolean).join(' '),
    is_fired: Boolean(row.is_fired),
  };
}

function fullNameLower(data) {
  return normalizeSearch([data.last_name, data.first_name, data.middle_name].filter(Boolean).join(' '));
}

function createEmployeesRepo(db) {
  const getStmt = db.prepare(`${SELECT_EMPLOYEES} WHERE e.id = ?`);

  function get(id) {
    const row = getStmt.get(id);
    return row ? toDto(row) : null;
  }

  /**
   * Список сотрудников с необязательными фильтрами.
   * Поиск по ФИО: каждое введенное слово должно встретиться в ФИО (в любом порядке).
   */
  function list({ departmentId, positionId, search, status } = {}) {
    const where = [];
    const params = [];

    if (departmentId) {
      where.push('e.department_id = ?');
      params.push(departmentId);
    }
    if (positionId) {
      where.push('e.position_id = ?');
      params.push(positionId);
    }
    if (status === 'active') where.push('e.is_fired = 0');
    if (status === 'fired') where.push('e.is_fired = 1');

    if (search) {
      normalizeSearch(search)
        .split(' ')
        .filter(Boolean)
        .forEach((word) => {
          where.push("e.full_name_lower LIKE ? ESCAPE '\\'");
          params.push(`%${escapeLike(word)}%`);
        });
    }

    const sql = `${SELECT_EMPLOYEES}
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY e.full_name_lower, e.id`;

    return db.prepare(sql).all(...params).map(toDto);
  }

  const departmentExistsStmt = db.prepare('SELECT 1 FROM departments WHERE id = ?');
  const positionExistsStmt = db.prepare('SELECT 1 FROM positions WHERE id = ?');

  const departmentExists = (id) => Boolean(departmentExistsStmt.get(id));
  const positionExists = (id) => Boolean(positionExistsStmt.get(id));

  const insertStmt = db.prepare(`
    INSERT INTO employees (
      last_name, first_name, middle_name, full_name_lower, birth_date, passport, phone, email,
      address, department_id, position_id, salary, hire_date
    ) VALUES (
      @last_name, @first_name, @middle_name, @full_name_lower, @birth_date, @passport, @phone, @email,
      @address, @department_id, @position_id, @salary, @hire_date
    )`);

  function create(data) {
    const info = insertStmt.run({
      last_name: data.last_name,
      first_name: data.first_name,
      middle_name: data.middle_name,
      full_name_lower: fullNameLower(data),
      birth_date: data.birth_date,
      passport: data.passport,
      phone: data.phone,
      email: data.email,
      address: data.address,
      department_id: data.department_id,
      position_id: data.position_id,
      salary: data.salary,
      hire_date: data.hire_date,
    });
    return get(info.lastInsertRowid);
  }

  // Уволенных не трогаем: условие is_fired = 0 дублирует проверку в маршруте
  const updateStmt = db.prepare(`
    UPDATE employees SET
      last_name = @last_name, first_name = @first_name, middle_name = @middle_name,
      full_name_lower = @full_name_lower, birth_date = @birth_date, passport = @passport,
      phone = @phone, email = @email, address = @address,
      department_id = @department_id, position_id = @position_id,
      salary = @salary, hire_date = @hire_date,
      updated_at = datetime('now')
    WHERE id = @id AND is_fired = 0`);

  function update(id, data) {
    const info = updateStmt.run({
      id,
      last_name: data.last_name,
      first_name: data.first_name,
      middle_name: data.middle_name,
      full_name_lower: fullNameLower(data),
      birth_date: data.birth_date,
      passport: data.passport,
      phone: data.phone,
      email: data.email,
      address: data.address,
      department_id: data.department_id,
      position_id: data.position_id,
      salary: data.salary,
      hire_date: data.hire_date,
    });
    return info.changes ? get(id) : null;
  }

  const fireStmt = db.prepare(`
    UPDATE employees SET is_fired = 1, fired_date = @fired_date, updated_at = datetime('now')
    WHERE id = @id AND is_fired = 0`);

  /** Увольнение: строка остается в таблице, меняются только флаг и дата. */
  function fire(id, firedDate) {
    const info = fireStmt.run({ id, fired_date: firedDate });
    return info.changes ? get(id) : null;
  }

  return {
    get,
    list,
    create,
    departmentExists,
    positionExists,
    update,
    fire,
  };
}

module.exports = { createEmployeesRepo, normalizeSearch };
