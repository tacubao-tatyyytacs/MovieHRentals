const message = document.getElementById('message');

document.getElementById('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  message.textContent = '';
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(event.target)))
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    window.location.href = data.home;
  } catch (error) {
    message.textContent = error.message;
    button.disabled = false;
  }
});
