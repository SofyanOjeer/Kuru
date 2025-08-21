async function getJSON(url) {
  const resp = await fetch(url);
  const json = await resp.json().catch(()=>({}));
  return { ok: resp.ok, json };
}

async function putJSON(url, data) {
  const resp = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const json = await resp.json().catch(()=>({}));
  return { ok: resp.ok, json };
}

async function del(url) {
  const resp = await fetch(url, { method: 'DELETE' });
  const json = await resp.json().catch(()=>({}));
  return { ok: resp.ok, json };
}

const grid = document.getElementById('grid');
const info = document.getElementById('info');

async function loadLibrary() {
  info.textContent = 'Chargement…';
  const { ok, json } = await getJSON('/api/user-animes/details');
  grid.innerHTML = '';
  if (!ok) {
    info.textContent = (json && json.error) ? json.error : 'Erreur de chargement';
    info.className = 'bad';
    return;
  }
  if (!Array.isArray(json) || json.length === 0) {
    info.textContent = "Votre bibliothèque est vide. Ajoutez des animes depuis la page Découvrir.";
    info.className = '';
    return;
  }
  info.textContent = json.length + ' animes';
  info.className = '';
  json.forEach(a => {
    const div = document.createElement('div');
    div.className = 'card anime-card';
    div.innerHTML = `
      <img src="${a.cover}" alt="${a.title}">
      <h3>${a.title}</h3>
      <p>${a.year || ''} • ${a.episodes || '?'} eps • Score: ${a.score ?? 'NA'}</p>
      <p>Statut: <strong>${a.statut}</strong> ${a.note != null ? '• Note: ' + a.note + '/10' : ''}</p>
    `;
    grid.appendChild(div);
  });
}

loadLibrary();
