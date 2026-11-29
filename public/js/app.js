import { api } from './api.js';
import { renderTable } from './table.js';
import { showToast } from './toast.js';
import { initFilters } from './filters.js';
import { initForm } from './form.js';
import { initFire } from './fire.js';

const tbody = document.querySelector('#employees-body');
const counter = document.querySelector('#counter');

const state = { employees: [], filters: {} };
let requestSeq = 0;

function renderCounter(employees) {
  const fired = employees.filter((e) => e.is_fired).length;
  counter.textContent = `Сотрудников: ${employees.length}${fired ? ` · из них уволено: ${fired}` : ''}`;
}

async function loadEmployees() {
  const seq = ++requestSeq; // на случай, если ответы придут не по порядку
  try {
    const employees = await api.listEmployees(state.filters);
    if (seq !== requestSeq) return;
    state.employees = employees;
    renderTable(tbody, employees);
    renderCounter(employees);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function init() {
  const [departments, positions] = await Promise.all([api.departments(), api.positions()]);

  initFilters({
    departments,
    positions,
    onChange: (filters) => {
      state.filters = filters;
      loadEmployees();
    },
  });

  const form = initForm({
    departments,
    positions,
    onSaved: (employee, action) => {
      showToast(action === 'created' ? `Сотрудник добавлен: ${employee.full_name}` : 'Изменения сохранены');
      loadEmployees();
    },
  });
  document.querySelector('#add-btn').addEventListener('click', form.openCreate);

  const fire = initFire({
    onFired: (employee) => {
      showToast(`Сотрудник уволен: ${employee.full_name}`);
      loadEmployees();
    },
  });

  tbody.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const id = Number(button.closest('tr').dataset.id);
    const employee = state.employees.find((e) => e.id === id);
    if (!employee) return;

    if (button.dataset.action === 'edit') form.openEdit(employee);
    if (button.dataset.action === 'fire') fire.open(employee);
  });

  await loadEmployees();
}

init().catch((err) => showToast(err.message || 'Не удалось загрузить данные', 'error'));
