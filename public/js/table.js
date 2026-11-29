import {
  escapeHtml, formatDate, formatMoney, formatPassport, formatPhone,
} from './format.js';

function renderRow(e) {
  const fired = e.is_fired;
  return `
    <tr class="${fired ? 'is-fired' : ''}" data-id="${e.id}">
      <td>
        <span class="name">${escapeHtml(e.full_name)}</span>
        ${fired ? `<span class="sub"><span class="badge badge-fired">Уволен</span> с ${formatDate(e.fired_date)}</span>` : ''}
      </td>
      <td class="nowrap">${formatDate(e.birth_date)}</td>
      <td class="nowrap">${formatPassport(e.passport)}</td>
      <td class="nowrap">${formatPhone(e.phone)}${e.email ? `<span class="sub">${escapeHtml(e.email)}</span>` : ''}</td>
      <td>${escapeHtml(e.address)}</td>
      <td>${escapeHtml(e.department)}</td>
      <td>${escapeHtml(e.position)}</td>
      <td class="num">${formatMoney(e.salary)}</td>
      <td class="nowrap">${formatDate(e.hire_date)}</td>
      <td>
        <div class="actions">
          <button type="button" class="btn btn-sm" data-action="edit" ${fired ? 'disabled title="Сотрудник уволен — редактирование заблокировано"' : ''}>Изменить</button>
          <button type="button" class="btn btn-sm btn-danger" data-action="fire" ${fired ? 'disabled title="Сотрудник уже уволен"' : ''}>Уволить</button>
        </div>
      </td>
    </tr>`;
}

/** Рисует строки таблицы; для пустого списка показывает подсказку. */
export function renderTable(tbody, employees) {
  if (!employees.length) {
    const columns = tbody.closest('table').tHead.rows[0].cells.length;
    tbody.innerHTML = `<tr><td class="empty" colspan="${columns}">Сотрудники не найдены</td></tr>`;
    return;
  }
  tbody.innerHTML = employees.map(renderRow).join('');
}
