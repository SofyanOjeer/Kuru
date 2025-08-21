# Anymiru MVP (auth + bibliothèque + ajout à la liste)

## 1) Prérequis
- Node.js 18+
- MySQL/MariaDB

## 2) Installation
```bash
npm install
cp .env.example .env
# édite .env avec vos identifiants MySQL et SESSION_SECRET
mysql -u root -p < sql/schema.sql
npm start
```

Ouvrez http://localhost:3000/login.html pour créer un compte, puis allez sur http://localhost:3000/animes.html pour chercher et ajouter des animes à votre liste.

## Notes
- Les sessions sont stockées en mémoire (OK pour dev). Pour la prod, utilisez un store (MySQL/Redis).
- L’API AniList ne nécessite pas de token pour la **lecture**.
