async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    // пустой или не-JSON ответ
  }

  if (!response.ok) {
    const error = new Error(data?.error || `Ошибка запроса (${response.status})`);
    error.status = response.status;
    error.fields = data?.fields || {};
    throw error;
  }
  return data;
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });

export const api = {
  departments: () => request('/api/departments'),
  positions: () => request('/api/positions'),

  /** filters: { search, department_id, position_id, status } — пустые значения пропускаются */
  listEmployees(filters = {}) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value) query.set(key, value);
    }
    const qs = query.toString();
    return request(`/api/employees${qs ? `?${qs}` : ''}`);
  },
  createEmployee: (data) => request('/api/employees', json('POST', data)),
  updateEmployee: (id, data) => request(`/api/employees/${id}`, json('PUT', data)),
  fireEmployee: (id, firedDate) => request(`/api/employees/${id}/fire`, json('POST', { fired_date: firedDate })),
};
