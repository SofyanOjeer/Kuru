const express = require('express');
const router = express.Router();

async function fetchAniList(query, variables) {
  const resp = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({ query, variables })
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error('AniList error: ' + text);
  }
  const json = await resp.json();
  return json.data;
}

const TRENDING_QUERY = `
query ($page:Int, $perPage:Int) {
  Page(page:$page, perPage:$perPage) {
    pageInfo { currentPage hasNextPage lastPage }
    media(type: ANIME, sort: POPULARITY_DESC) {
      id
      title { romaji english native }
      averageScore
      episodes
      coverImage { medium large }
      genres
      startDate { year }
      description(asHtml:false)
    }
  }
}`;

function buildFilteredQuery(args) {
  const vars = [];
  const filters = ["type: ANIME", "sort: POPULARITY_DESC"];
  if (args.hasQ) { vars.push("$q:String"); filters.push("search:$q"); }
  if (args.hasYear) { vars.push("$seasonYear:Int"); filters.push("seasonYear:$seasonYear"); }
  if (args.hasGenres) { vars.push("$genres:[String]"); filters.push("genre_in:$genres"); }
  if (args.hasMinScore) { vars.push("$minScore:Int"); filters.push("averageScore_greater:$minScore"); }
  if (args.hasMaxScore) { vars.push("$maxScore:Int"); filters.push("averageScore_lesser:$maxScore"); }
  // NOTE: episodes filter is handled AFTER fetch to include unknown episode counts.
  const varDecl = vars.length ? ", " + vars.join(", ") : "";
  const query = `
query ($page:Int, $perPage:Int${varDecl}) {
  Page(page:$page, perPage:$perPage) {
    pageInfo { currentPage hasNextPage lastPage }
    media(${filters.join("\n      ")}) {
      id
      title { romaji english native }
      averageScore
      episodes
      coverImage { medium large }
      genres
      startDate { year }
      description(asHtml:false)
    }
  }
}`;
  return query;
}

router.get('/animes', async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const year = req.query.year ? Number(req.query.year) : null;
    const genre = (req.query.genre || '').trim() || null;
    const genres = genre ? [genre] : null;

    const page = Math.max(1, Number(req.query.page || 1));
    const perPage = Math.min(Math.max(Number(req.query.perPage || 20), 1), 50);

    const minScore10 = (req.query.minScore !== undefined && req.query.minScore !== '') ? Number(req.query.minScore) : null;
    const maxScore10 = (req.query.maxScore !== undefined && req.query.maxScore !== '') ? Number(req.query.maxScore) : null;
    const minScore = (minScore10 != null && !isNaN(minScore10)) ? Math.round(minScore10 * 10) : null;
    const maxScore = (maxScore10 != null && !isNaN(maxScore10)) ? Math.round(maxScore10 * 10) : null;

    // episodes: client sends maxEps (<=). We will filter client-side to include unknown episodes.
    const maxEps = (req.query.maxEps !== undefined && req.query.maxEps !== '') ? Number(req.query.maxEps) : null;

    const hasQ = !!q;
    const hasYear = year != null && !isNaN(year);
    const hasGenres = Array.isArray(genres) && genres.length > 0;
    const hasMinScore = minScore != null && !isNaN(minScore);
    const hasMaxScore = maxScore != null && !isNaN(maxScore);
    const useFilters = hasQ || hasYear || hasGenres || hasMinScore || hasMaxScore;

    let data;
    if (!useFilters) {
      data = await fetchAniList(TRENDING_QUERY, { page, perPage });
    } else {
      const query = buildFilteredQuery({ hasQ, hasYear, hasGenres, hasMinScore, hasMaxScore });
      const variables = { page, perPage };
      if (hasQ) variables.q = q;
      if (hasYear) variables.seasonYear = year;
      if (hasGenres) variables.genres = genres;
      if (hasMinScore) variables.minScore = minScore;
      if (hasMaxScore) variables.maxScore = maxScore;
      data = await fetchAniList(query, variables);
    }

    let items = data.Page.media.map(m => ({
      id: m.id,
      title: m.title.romaji || m.title.english || m.title.native,
      score: m.averageScore,
      episodes: m.episodes,
      cover: m.coverImage.large || m.coverImage.medium,
      genres: m.genres,
      year: m.startDate?.year || null,
      description: m.description
    }));

    // Post-filter by episodes <= maxEps while keeping unknown episodes
    if (maxEps != null && !isNaN(maxEps)) {
      items = items.filter(it => it.episodes == null || it.episodes <= maxEps);
    }

    const pageInfo = data.Page.pageInfo;
    res.json({ page: pageInfo.currentPage, lastPage: pageInfo.lastPage ?? null, hasNextPage: pageInfo.hasNextPage, items });
  } catch (e) {
    console.error("Error /api/animes:", e);
    res.status(500).json({ error: 'Failed to fetch animes' });
  }
});

const DETAIL_QUERY = `
query ($id:Int) {
  Media(id:$id, type: ANIME) {
    id
    title { romaji english native }
    description(asHtml:false)
    averageScore
    episodes
    genres
    startDate { year month day }
    coverImage { large }
    bannerImage
    trailer { id site thumbnail }
  }
}`;

router.get('/anime/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const data = await fetchAniList(DETAIL_QUERY, { id });
    const m = data.Media;
    if (!m) return res.status(404).json({ error: 'Not found' });
    res.json({
      id: m.id,
      title: m.title.romaji || m.title.english || m.title.native,
      description: m.description,
      score: m.averageScore,
      episodes: m.episodes,
      genres: m.genres,
      year: m.startDate?.year || null,
      cover: m.coverImage?.large,
      banner: m.bannerImage,
      trailer: m.trailer
    });
  } catch (e) {
    console.error("Error /api/anime/:id:", e);
    res.status(500).json({ error: 'Failed to fetch anime detail' });
  }
});

module.exports = router;
