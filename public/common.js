const nativeFetch = window.fetch.bind(window);
window.fetch = async (...args) => {
  const response = await nativeFetch(...args);
  if (response.status === 401) window.location.href = '/login.html';
  return response;
};

const LINKS = {
  Administrator: [['Admin', '/admin.html'], ['Manager', '/manager.html'], ['Clerk', '/clerk.html']],
  Manager: [['Manager', '/manager.html'], ['Clerk', '/clerk.html']],
  Clerk: [['Clerk', '/clerk.html']],
  Inventory: [['Inventory', '/admin.html']]
};

window.ready = (async () => {
  const response = await fetch('/api/auth/me');
  const me = await response.json();
  document.getElementById('who').textContent = me.first_name + ' ' + me.last_name + ' (' + me.role + ')';
  const nav = document.getElementById('nav');
  for (const [label, href] of [...LINKS[me.role], ['Public catalog', '/']]) {
    nav.append(Object.assign(document.createElement('a'), { textContent: label, href }));
  }
  document.getElementById('logout').addEventListener('click', async () => {
    await nativeFetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login.html';
  });
  return me;
})();
