import { api } from './api.js';
import { todayIso } from './format.js';

/**
 * Окно подтверждения увольнения с выбором даты (по умолчанию — сегодня).
 * onFired(employee) вызывается после успешного увольнения.
 */
export function initFire({ onFired }) {
  const dialog = document.querySelector('#fire-dialog');
  const form = document.querySelector('#fire-form');
  const nameEl = document.querySelector('#fire-name');
  const errorEl = document.querySelector('#fire-error');
  const dateInput = form.elements.fired_date;
  let employee = null;

  function open(target) {
    employee = target;
    nameEl.textContent = target.full_name;
    dateInput.min = target.hire_date;
    dateInput.max = todayIso();
    dateInput.value = todayIso();
    errorEl.textContent = '';
    dialog.showModal();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const fired = await api.fireEmployee(employee.id, dateInput.value);
      dialog.close();
      onFired(fired);
    } catch (err) {
      errorEl.textContent = err.fields?.fired_date || err.message;
    }
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });

  return { open };
}
