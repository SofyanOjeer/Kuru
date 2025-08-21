const express = require('express');
const { pool } = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

router.post('/anime/:id/add', requireAuth, async (req, res) => {
  try {
    const anilistId = parseInt(req.params.id, 10);
    if (!anilistId) return res.status(400).json({ error: 'Invalid id' });
    const { statut = 'A_VOIR', note = null } = req.body || {};
    const userId = req.session.userId;
    await pool.query(
      `INSERT INTO user_animes (user_id, anilist_id, statut, note)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE statut=VALUES(statut), note=VALUES(note)`,
      [userId, anilistId, statut, note]
    );
    res.status(201).json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to add anime' });
  }
});

router.get('/user-animes', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const [rows] = await pool.query('SELECT id, anilist_id, statut, note, date_ajout FROM user_animes WHERE user_id=? ORDER BY date_ajout DESC', [userId]);
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to list user animes' });
  }
});

module.exports = router;

router.get('/user-animes/details', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const [rows] = await pool.query('SELECT id, anilist_id, statut, note, date_ajout FROM user_animes WHERE user_id=? ORDER BY date_ajout DESC', [userId]);
    if (rows.length === 0) return res.json([]);

    const ids = [...new Set(rows.map(r => r.anilist_id))];
    // Batch to respect typical limits (e.g., 50 ids per call)
    const chunk = (arr, size) => arr.reduce((acc, _, i) => (i % size ? acc : [...acc, arr.slice(i, i+size)]), []);
    const chunks = chunk(ids, 50);

    const allDetails = [];
    const fetchAniList = async (query, variables) => {
      const resp = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ query, variables })
      });
      if (!resp.ok) throw new Error('AniList error ' + (await resp.text()));
      const j = await resp.json();
      return j.data;
    };

    const QUERY = `
    query ($ids:[Int]) {
      Page(perPage: 50) {
        media(type: ANIME, id_in: $ids) {
          id
          title { romaji english native }
          coverImage { large }
          averageScore
          episodes
          genres
          startDate { year }
        }
      }
    }`;

    for (const idsPart of chunks) {
      const data = await fetchAniList(QUERY, { ids: idsPart });
      const media = data.Page.media.map(m => ({
        id: m.id,
        title: m.title.romaji || m.title.english || m.title.native,
        cover: m.coverImage.large,
        score: m.averageScore,
        episodes: m.episodes,
        genres: m.genres,
        year: m.startDate?.year || null
      }));
      allDetails.push(...media);
    }

    // Merge with user rows
    const byId = Object.fromEntries(allDetails.map(m => [m.id, m]));
    const merged = rows.map(r => ({
      userAnimeId: r.id,
      anilist_id: r.anilist_id,
      statut: r.statut,
      note: r.note,
      date_ajout: r.date_ajout,
      ...byId[r.anilist_id]
    })).filter(x => x.id); // keep those resolved

    res.json(merged);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch details' });
  }
});

router.get('/user-anime/:id', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;
    const anilistId = parseInt(req.params.id, 10);
    if (!anilistId) return res.status(400).json({ error: 'Invalid id' });
    const [rows] = await pool.query(
      'SELECT id, anilist_id, statut, note, date_ajout FROM user_animes WHERE user_id=? AND anilist_id=? LIMIT 1',
      [userId, anilistId]
    );
    if (rows.length === 0) return res.json(null);
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch user anime' });
  }
});
