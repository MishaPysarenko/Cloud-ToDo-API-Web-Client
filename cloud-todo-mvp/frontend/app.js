const els = {
  apiUrl: document.getElementById('apiUrl'),
  apiKey: document.getElementById('apiKey'),
  saveSettings: document.getElementById('saveSettings'),
  filterStatus: document.getElementById('filterStatus'),
  filterPriority: document.getElementById('filterPriority'),
  refreshTasks: document.getElementById('refreshTasks'),
  createForm: document.getElementById('createForm'),
  title: document.getElementById('title'),
  description: document.getElementById('description'),
  status: document.getElementById('status'),
  priority: document.getElementById('priority'),
  dueDate: document.getElementById('dueDate'),
  tasks: document.getElementById('tasks'),
  statusText: document.getElementById('statusText')
};

function loadSettings() {
  els.apiUrl.value = localStorage.getItem('apiUrl') || 'http://localhost:8080';
  els.apiKey.value = localStorage.getItem('apiKey') || 'dev-api-key';
}

function saveSettings() {
  localStorage.setItem('apiUrl', els.apiUrl.value.trim());
  localStorage.setItem('apiKey', els.apiKey.value.trim());
}

async function api(path, options = {}) {
  const apiUrl = localStorage.getItem('apiUrl') || els.apiUrl.value.trim();
  const apiKey = localStorage.getItem('apiKey') || els.apiKey.value.trim();
  const res = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      ...(options.headers || {})
    }
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(data?.message || `Request failed: ${res.status}`);
  }
  return data;
}

function taskHtml(task) {
  return `
    <div class="task">
      <strong>${escapeHtml(task.title)}</strong>
      <div>${escapeHtml(task.description || '')}</div>
      <div class="task-meta">
        <span class="badge">${task.status}</span>
        <span class="badge">${task.priority}</span>
        <span>${task.dueDate || 'no due date'}</span>
      </div>
      <div class="actions">
        <button class="small" data-action="next" data-id="${task.id}">Toggle status</button>
        <button class="small" data-action="done" data-id="${task.id}">Mark done</button>
        <button class="small" data-action="delete" data-id="${task.id}">Delete</button>
      </div>
    </div>
  `;
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[ch]);
}

async function loadTasks() {
  const params = new URLSearchParams();
  if (els.filterStatus.value) params.set('status', els.filterStatus.value);
  if (els.filterPriority.value) params.set('priority', els.filterPriority.value);
  params.set('limit', '50');
  const data = await api(`/api/tasks?${params.toString()}`);
  els.tasks.innerHTML = data.items.length ? data.items.map(taskHtml).join('') : '<p>No tasks yet.</p>';
  els.statusText.textContent = `total: ${data.total}`;
}

els.saveSettings.addEventListener('click', async () => {
  saveSettings();
  await loadTasks().catch((error) => alert(error.message));
});

els.refreshTasks.addEventListener('click', async () => {
  await loadTasks().catch((error) => alert(error.message));
});

els.createForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await api('/api/tasks', {
    method: 'POST',
    body: JSON.stringify({
      title: els.title.value,
      description: els.description.value,
      status: els.status.value,
      priority: els.priority.value,
      dueDate: els.dueDate.value || null
    })
  });
  els.createForm.reset();
  els.priority.value = 'MEDIUM';
  await loadTasks();
});

els.tasks.addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  const current = await api(`/api/tasks/${id}`);
  if (action === 'delete') {
    await api(`/api/tasks/${id}`, { method: 'DELETE' });
  } else if (action === 'done') {
    await api(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'DONE' }) });
  } else if (action === 'next') {
    const next = current.status === 'NEW' ? 'IN_PROGRESS' : current.status === 'IN_PROGRESS' ? 'DONE' : 'NEW';
    await api(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
  }
  await loadTasks();
});

loadSettings();
loadTasks().catch((error) => {
  els.tasks.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
});
