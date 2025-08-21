async function postJSON(url, data) {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const json = await resp.json().catch(()=>({}));
  return { ok: resp.ok, json };
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const { ok, json } = await postJSON('/api/login', {
    email: form.email.value,
    password: form.password.value
  });
  const msg = document.getElementById('loginMsg');
  if (ok) {
    msg.textContent = 'Connecté. Redirection...';
    msg.className = 'good';
    setTimeout(() => location.href = '/animes.html', 600);
  } else {
    msg.textContent = json.error || 'Erreur';
    msg.className = 'bad';
  }
});

document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const { ok, json } = await postJSON('/api/register', {
    pseudo: form.pseudo.value,
    email: form.email.value,
    password: form.password.value
  });
  const msg = document.getElementById('registerMsg');
  if (ok) {
    msg.textContent = 'Compte créé. Redirection...';
    msg.className = 'good';
    setTimeout(() => location.href = '/animes.html', 600);
  } else {
    msg.textContent = json.error || 'Erreur';
    msg.className = 'bad';
  }
});
