// Simple i18n with localStorage
const I18N = {
  en: {
    discover: "Discover",
    library: "My Library",
    account: "Account",
    searchPlaceholder: "Search (e.g., Parasyte)",
    year: "Year",
    genre_all: "All genres",
    note_min: "Min rating",
    note_max: "Max rating",
    episodes_le: "Episodes ≤",
    logout: "Logout",
    results: "results",
    previous: "Previous",
    next: "Next",
    page: "Page",
    add_to_list: "Add to my list:",
    added_ok: "Added ✔",
    must_login: "You must be logged in (go to Login page).",
    error: "Error",
    note: "Rating",
    eps_short: "eps",
    already_in_list: "In your list:",
    open_youtube: "Open on YouTube ↗",
    login_title: "Login",
    register_title: "Register",
    email: "Email",
    password: "Password",
    pseudo: "Username",
    create_account: "Create account",
    sign_in: "Sign in",
    connected_redirect: "Connected. Redirecting...",
    created_redirect: "Account created. Redirecting...",
    library_empty: "Your library is empty. Add anime from Discover.",
    status_A_VOIR: "To watch",
    status_EN_COURS: "Watching",
    status_TERMINE: "Completed",
    status_SUSPENDU: "On hold",
    status_ABANDONNE: "Dropped"
  },
  fr: {
    discover: "Découvrir",
    library: "Ma Bibliothèque",
    account: "Compte",
    searchPlaceholder: "Rechercher (ex: Parasyte)",
    year: "Année",
    genre_all: "Tous genres",
    note_min: "Note min",
    note_max: "Note max",
    episodes_le: "Épisodes ≤",
    logout: "Déconnexion",
    results: "résultats",
    previous: "Précédent",
    next: "Suivant",
    page: "Page",
    add_to_list: "Ajouter à ma liste :",
    added_ok: "Ajouté ✔",
    must_login: "Vous devez être connecté (allez sur la page Connexion).",
    error: "Erreur",
    note: "Note",
    eps_short: "eps",
    already_in_list: "Déjà dans votre liste :",
    open_youtube: "Ouvrir sur YouTube ↗",
    login_title: "Connexion",
    register_title: "Inscription",
    email: "Email",
    password: "Mot de passe",
    pseudo: "Pseudo",
    create_account: "Créer un compte",
    sign_in: "Se connecter",
    connected_redirect: "Connecté. Redirection...",
    created_redirect: "Compte créé. Redirection...",
    library_empty: "Votre bibliothèque est vide. Ajoutez des animes depuis Découvrir.",
    status_A_VOIR: "À voir",
    status_EN_COURS: "En cours",
    status_TERMINE: "Terminé",
    status_SUSPENDU: "Suspendu",
    status_ABANDONNE: "Abandonné"
  }
};

function getLang() {
  return localStorage.getItem('lang') || 'fr';
}
function setLang(lang) {
  localStorage.setItem('lang', lang);
  applyI18n();
}
function t(key) {
  const lang = getLang();
  return (I18N[lang] && I18N[lang][key]) || key;
}

function applyI18n() {
  // placeholders
  const q = document.getElementById('q');
  if (q) q.placeholder = t('searchPlaceholder');
  // data-i18n text nodes
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
  // genre select first option
  const genre = document.getElementById('genre');
  if (genre && genre.options.length) {
    genre.options[0].textContent = t('genre_all');
  }
  // update labels that include dynamic spans
  const minScoreLblTitle = document.getElementById('minScoreLblTitle');
  const maxScoreLblTitle = document.getElementById('maxScoreLblTitle');
  const epsLblTitle = document.getElementById('epsLblTitle');
  if (minScoreLblTitle) minScoreLblTitle.textContent = t('note_min') + ': ';
  if (maxScoreLblTitle) maxScoreLblTitle.textContent = t('note_max') + ': ';
  if (epsLblTitle) epsLblTitle.textContent = t('episodes_le') + ' ';
}

window.addEventListener('DOMContentLoaded', applyI18n);
