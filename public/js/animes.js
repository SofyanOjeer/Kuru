// Debounce helper
function debounce(fn, delay=300) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}

async function getJSON(url) {
  const resp = await fetch(url);
  const json = await resp.json().catch(()=>({}));
  return { ok: resp.ok, json };
}

async function postJSON(url, data) {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const json = await resp.json().catch(()=>({}));
  return { ok: resp.ok, json };
}

const grid = document.getElementById('grid');
const info = document.getElementById('info');
const qInput = document.getElementById('q');
const yearInput = document.getElementById('year');
const genreSelect = document.getElementById('genre');
const minScoreInput = document.getElementById('minScore');
const maxScoreInput = document.getElementById('maxScore');
const epsSlider = document.getElementById('epsMax');
const epsLbl = document.getElementById('epsLbl');

const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const pageInfo = document.getElementById('pageInfo');

let state = { page: 1, perPage: 20, hasNextPage: false };

// map slider 0..6 to episode thresholds
const epsMap = [0, 12, 24, 50, 75, 100, 150];

function buildQuery() {
  const p = new URLSearchParams();
  if (qInput.value) p.set('q', qInput.value);
  if (yearInput.value) p.set('year', yearInput.value);
  if (genreSelect.value) p.set('genre', genreSelect.value);
  const minScore = parseFloat(minScoreInput.value);
  const maxScore = parseFloat(maxScoreInput.value);
  if (!isNaN(minScore) && minScore > 0) p.set('minScore', String(minScore));
  if (!isNaN(maxScore) && maxScore < 10) p.set('maxScore', String(maxScore));

  const epsMin = epsMap[Number(epsSlider.value) || 0];
  if (epsMin > 0) p.set('maxEps', String(epsMin));

  p.set('page', state.page);
  p.set('perPage', state.perPage);
  return '/api/animes?' + p.toString();
}

async function loadAnimes() {
  info.textContent = 'Chargement...';
  const { ok, json } = await getJSON(buildQuery());
  grid.innerHTML = '';
  if (!ok) {
    info.textContent = json.error || 'Erreur de chargement';
    info.className = 'bad';
    return;
  }
  state.hasNextPage = !!json.hasNextPage;
  pageInfo.textContent = `Page ${json.page}${json.lastPage ? (' / ' + json.lastPage) : ''}`;
  prevBtn.disabled = state.page <= 1;
  nextBtn.disabled = !state.hasNextPage;

  info.textContent = json.items.length + ' résultats';
  info.className = '';
  json.items.forEach(a => {
    const note = (a.score != null) ? (a.score / 10).toFixed(1) : 'NA';
    const div = document.createElement('div');
    div.className = 'card anime-card';
    div.innerHTML = `
      <img src="${a.cover}" alt="${a.title}" data-id="${a.id}" class="poster">
      <h3 data-id="${a.id}" class="title">${a.title}</h3>
      <p>${a.year || ''} • ${a.episodes || '?'} eps • Note: ${note} ${note !== 'NA' ? '★' : ''}</p>
      <button data-id="${a.id}">➕ Ajouter à ma liste</button>
    `;
    div.querySelector('button').addEventListener('click', (e) => {
      e.stopPropagation();
      addToList(a.id);
    });
    // click on image/title to open modal
    div.querySelector('.poster').addEventListener('click', () => openDetail(a.id));
    div.querySelector('.title').addEventListener('click', () => openDetail(a.id));
    grid.appendChild(div);
  });
}

async function addToList(id) {
  const { ok, json } = await postJSON('/api/anime/' + id + '/add', { statut: 'A_VOIR' });
  if (ok) {
    alert('Ajouté à votre liste ✔');
  } else if (json && json.error === 'Unauthorized') {
    alert('Vous devez être connecté (allez sur la page Connexion).');
  } else {
    alert(json.error || 'Erreur');
  }
}

const debouncedSearch = debounce(() => {
  // update labels
  document.getElementById('minScoreLbl').textContent = Number(minScoreInput.value).toFixed(1);
  document.getElementById('maxScoreLbl').textContent = Number(maxScoreInput.value).toFixed(1);
  const epsMin = epsMap[Number(epsSlider.value) || 0];
  epsLbl.textContent = String(epsMin);
  // restart pagination
  state.page = 1;
  loadAnimes();
}, 250);

// Auto-search on all inputs
[qInput, yearInput, genreSelect, minScoreInput, maxScoreInput, epsSlider].forEach(el => {
  el.addEventListener('input', debouncedSearch);
  el.addEventListener('change', debouncedSearch);
});

prevBtn.addEventListener('click', () => { if (state.page > 1) { state.page--; loadAnimes(); } });
nextBtn.addEventListener('click', () => { if (state.hasNextPage) { state.page++; loadAnimes(); } });

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await postJSON('/api/logout', {});
  alert('Déconnecté');
});

// Modal
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modalBody');
const modalClose = document.getElementById('modalClose');
modalClose.addEventListener('click', () => modal.classList.add('hidden'));
modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });

async function openDetail(id) {
  const { ok, json } = await getJSON('/api/anime/' + id);
  if (!ok) { alert(json.error || 'Erreur'); return; }
  const note = (json.score != null) ? (json.score / 10).toFixed(1) : 'NA';
  let trailerEmbed = '';
  if (json.trailer && json.trailer.site === 'youtube' && json.trailer.id) {
    const ytId = json.trailer.id;
    trailerEmbed = `<iframe class="trailer" src="https://www.youtube-nocookie.com/embed/${ytId}?rel=0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="lazy"></iframe><div style="margin-top:.5rem;"><a href="https://www.youtube.com/watch?v=${ytId}" target="_blank" rel="noopener">Ouvrir sur YouTube ↗</a></div>`;
  }
  
  modalBody.innerHTML = `
    <h2>${json.title}</h2>
    <p>${json.year || ''} • ${json.episodes || '?'} eps • Note: ${note} ${note !== 'NA' ? '★' : ''}</p>
    <div style="margin:.5rem 0;">${(json.genres || []).map(g => `<span class="tag">${g}</span>`).join(' ')}</div>
    <p class="desc">${json.description || ''}</p>
    <div class="card" style="margin-top: .75rem;">
      <label for="statusSelect">Ajouter à ma liste:</label>
      <select id="statusSelect" style="margin:0 .5rem;">
        <option value="A_VOIR">À voir</option>
        <option value="EN_COURS">En cours</option>
        <option value="TERMINE">Terminé</option>
        <option value="SUSPENDU">Suspendu</option>
        <option value="ABANDONNE">Abandonné</option>
      </select>
      <button id="addBtn">Ajouter</button>
    </div>
    ${trailerEmbed}
  `;

  modal.classList.remove('hidden');
  // Prefill status if already in user's list
  try {
    const resp = await fetch('/api/user-anime/' + id);
    if (resp.ok) {
      const existing = await resp.json();
      if (existing && existing.statut) {
        const statusSelectEl = document.getElementById('statusSelect');
        if (statusSelectEl) statusSelectEl.value = existing.statut;
        const infoP = document.createElement('p');
        infoP.innerHTML = `Déjà dans votre liste : <strong>${existing.statut}</strong>`;
        modalBody.insertBefore(infoP, modalBody.querySelector('.card'));
      }
    }
  } catch(_) {}

  const addBtn = document.getElementById('addBtn');
  const statusSelect = document.getElementById('statusSelect');
  if (addBtn) {
    addBtn.addEventListener('click', async () => {
      const statut = statusSelect.value || 'A_VOIR';
      const { ok, json: j } = await postJSON('/api/anime/' + id + '/add', { statut });
      if (ok) alert('Ajouté ✔'); else alert((j && j.error) || 'Erreur');
    });
  }

}

// Initialize labels and load
document.getElementById('minScoreLbl').textContent = Number(minScoreInput.value).toFixed(1);
document.getElementById('maxScoreLbl').textContent = Number(maxScoreInput.value).toFixed(1);
epsLbl.textContent = String(epsMap[Number(epsSlider.value) || 0]);

// Initial load: popular (no filters) with pagination 20
loadAnimes();
