const request = async (path, options = {}) => {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const error = new Error(body?.error || `API request failed: ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return response.status === 204 ? null : response.json();
};

export const loadTasks = async () => (await request('/api/tasks')).items;

export const saveTasks = async (tasks) => {
  await request('/api/tasks', {
    method: 'PUT',
    body: JSON.stringify(tasks),
  });
};

export const loadList = async (storageKey) =>
  (await request(`/api/lists/${encodeURIComponent(storageKey)}`)).items;

export const saveList = async (storageKey, items) => {
  await request(`/api/lists/${encodeURIComponent(storageKey)}`, {
    method: 'PUT',
    body: JSON.stringify(items),
  });
};
