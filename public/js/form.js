import { api } from './api.js';
import { attachMask } from './masks.js';
import { todayIso } from './format.js';
import { formatPassport, formatPhone } from './format.js';

const REQUIRED_MESSAGES = {
  last_name: 'Укажите фамилию',
  first_name: 'Укажите имя',
  birth_date: 'Укажите дату рождения',
  passport: 'Укажите серию и номер паспорта',
  phone: 'Укажите телефон',
  address: 'Укажите адрес проживания',
  department_id: 'Выберите отдел',
  position_id: 'Выберите должность',
  salary: 'Укажите размер зарплаты',
  hire_date: 'Укажите дату приема на работу',
};

const digitsOf = (value) => String(value ?? '').replace(/\D/g, '');

/** Быстрая проверка на клиенте; полную проверку все равно делает сервер. */
function validateClient(data) {
  const errors = {};
  for (const [name, message] of Object.entries(REQUIRED_MESSAGES)) {
    if (!String(data[name] ?? '').trim()) errors[name] = message;
  }
  if (!errors.passport && digitsOf(data.passport).length !== 10) {
    errors.passport = 'Паспорт: серия (4 цифры) и номер (6 цифр)';
  }
  if (!errors.phone && digitsOf(data.phone).length !== 11) {
    errors.phone = 'Введите телефон полностью';
  }
  return errors;
}

function fillSelect(select, items) {
  select.replaceChildren(new Option('Выберите…', ''));
  for (const { id, name } of items) select.append(new Option(name, id));
}

/**
 * Форма сотрудника в модальном окне.
 * onSaved(employee, action) вызывается после успешного сохранения (action: 'created' | 'updated').
 */
export function initForm({ departments, positions, onSaved }) {
  const dialog = document.querySelector('#employee-dialog');
  const form = document.querySelector('#employee-form');
  const title = document.querySelector('#employee-dialog-title');
  const submit = document.querySelector('#employee-submit');
  const formError = document.querySelector('#form-error');
  let editingId = null;

  fillSelect(form.elements.department_id, departments);
  fillSelect(form.elements.position_id, positions);
  attachMask(form.elements.passport, 'passport');
  attachMask(form.elements.phone, 'phone');
  form.elements.birth_date.max = todayIso();
  form.elements.hire_date.max = todayIso();

  function setErrors(fields = {}, message = '') {
    for (const el of form.querySelectorAll('[data-error-for]')) {
      el.textContent = fields[el.dataset.errorFor] || '';
    }
    for (const control of form.elements) {
      if (control.name) control.setAttribute('aria-invalid', fields[control.name] ? 'true' : 'false');
    }
    formError.textContent = message;
  }

  function openCreate() {
    form.reset();
    setErrors();
    editingId = null;
    title.textContent = 'Новый сотрудник';
    dialog.showModal();
    form.elements.last_name.focus();
  }

  function openEdit(employee) {
    openCreate();
    editingId = employee.id;
    title.textContent = `Редактирование: ${employee.full_name}`;

    for (const name of [
      'last_name', 'first_name', 'middle_name', 'birth_date', 'email', 'address',
      'department_id', 'position_id', 'salary', 'hire_date',
    ]) {
      form.elements[name].value = employee[name] ?? '';
    }
    form.elements.passport.value = formatPassport(employee.passport);
    form.elements.phone.value = formatPhone(employee.phone);
  }

  async function save(data) {
    if (editingId) return { saved: await api.updateEmployee(editingId, data), action: 'updated' };
    return { saved: await api.createEmployee(data), action: 'created' };
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const data = Object.fromEntries(new FormData(form));
    const errors = validateClient(data);
    setErrors(errors);
    if (Object.keys(errors).length) {
      form.elements[Object.keys(errors)[0]].focus();
      return;
    }

    submit.disabled = true;
    try {
      const { saved, action } = await save(data);
      dialog.close();
      onSaved(saved, action);
    } catch (err) {
      setErrors(err.fields, err.message);
    } finally {
      submit.disabled = false;
    }
  });

  // Как только поле исправлено — убираем его ошибку
  form.addEventListener('input', (event) => {
    const { name } = event.target;
    if (!name) return;
    event.target.setAttribute('aria-invalid', 'false');
    const message = form.querySelector(`[data-error-for="${name}"]`);
    if (message) message.textContent = '';
  });

  dialog.addEventListener('click', (event) => {
    // клик по затемненному фону или по кнопке «Отмена»
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });

  return {
    openCreate,
    openEdit,
  };
}
