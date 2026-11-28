function fillSelect(select, items) {
  for (const { id, name } of items) {
    select.append(new Option(name, id));
  }
}

/**
 * Панель фильтров и поиска. При любом изменении вызывает onChange(filters).
 * Поиск по ФИО срабатывает с небольшой задержкой, чтобы не слать запрос на каждую букву.
 */
export function initFilters({ departments, positions, onChange }) {
  const search = document.querySelector('#search');
  const department = document.querySelector('#filter-department');
  const position = document.querySelector('#filter-position');
  const status = document.querySelector('#filter-status');
  const reset = document.querySelector('#filters-reset');

  fillSelect(department, departments);
  fillSelect(position, positions);

  const values = () => ({
    search: search.value.trim(),
    department_id: department.value,
    position_id: position.value,
    status: status.value,
  });

  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => onChange(values()), 250);
  });

  [department, position, status].forEach((select) => {
    select.addEventListener('change', () => onChange(values()));
  });

  reset.addEventListener('click', () => {
    clearTimeout(timer);
    search.value = '';
    [department, position, status].forEach((select) => { select.value = ''; });
    onChange(values());
  });
}
