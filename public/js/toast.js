let container;

/** Короткое уведомление в правом нижнем углу. type: 'success' | 'error' */
export function showToast(message, type = 'success') {
  if (!container) {
    container = document.createElement('div');
    container.className = 'toasts';
    document.body.append(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.textContent = message;
  container.append(toast);

  setTimeout(() => toast.remove(), 4500);
}
