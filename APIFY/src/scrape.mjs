#!/usr/bin/env node
/**
 * Scraping Facebook — page « Dieu Bâtit » via Apify
 *
 * - Posts (texte, date, liens, réactions, médias) : apify/facebook-posts-scraper
 * - Photos de la page (onglet Photos)              : apify/facebook-photos-scraper
 * - Téléchargement local de toutes les images
 * - Exports : posts.json, posts.csv, textes.txt, gallery.html, summary.json
 *
 * Usage :
 *   npm run scrape                              -> config.json (600 posts par défaut)
 *   npm run scrape -- --max=200                 -> limite à 200 posts
 *   npm run scrape -- --url=https://...         -> autre URL de page
 *   npm run scrape -- --no-page-photos --no-photos
 */

import { ApifyClient } from 'apify-client';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ACTOR_POSTS = 'apify/facebook-posts-scraper';
const ACTOR_PHOTOS = 'apify/facebook-photos-scraper';
const TERMINAL = new Set(['SUCCEEDED', 'FAILED', 'ABORTED', 'TIMED-OUT']);
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseArgs(argv) {
  const args = { max: null, pagePhotos: null, photos: null, url: null, runId: null, pagePhotosRunId: null };
  for (const raw of argv.slice(2)) {
    if (raw.startsWith('--max=')) args.max = Number(raw.split('=')[1]);
    else if (raw.startsWith('--url=')) args.url = raw.slice('--url='.length);
    else if (raw.startsWith('--run-id=')) args.runId = raw.slice('--run-id='.length);
    else if (raw.startsWith('--page-photos-run-id=')) args.pagePhotosRunId = raw.slice('--page-photos-run-id='.length);
    else if (raw === '--no-page-photos') args.pagePhotos = false;
    else if (raw === '--no-photos') args.photos = false;
  }
  return args;
}

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n);

function slug(value, fallback = 'item') {
  const s = String(value ?? '').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 80);
  return s || fallback;
}

function datePrefix(iso) {
  if (!iso) return '0000-00-00';
  return String(iso).slice(0, 10);
}

function extFromUrl(url, fallback = 'jpg') {
  try {
    const m = new URL(url).pathname.match(/\.(jpe?g|png|webp|gif)$/i);
    return m ? m[1].toLowerCase().replace('jpeg', 'jpg') : fallback;
  } catch {
    return fallback;
  }
}

const escapeHtml = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

function mediaPhotos(item) {
  const photos = [];
  for (const media of item.media ?? []) {
    const url = media?.photo_image?.uri || media?.thumbnail || media?.image || null;
    if (url) photos.push({ url, fbUrl: media?.url ?? null, mediaId: media?.id ?? null });
  }
  return photos;
}

async function checkToken(token) {
  let res;
  try {
    res = await fetch(`https://api.apify.com/v2/users/me?token=${encodeURIComponent(token)}`);
  } catch (err) {
    fail(`Impossible de joindre l'API Apify (${err.message}). Vérifie ta connexion internet.`);
  }
  if (res.status === 401) fail('Token Apify invalide (401). Vérifie APIFY_TOKEN dans le fichier .env.');
  if (!res.ok) fail(`Erreur API Apify : HTTP ${res.status}.`);
  const body = await res.json();
  const user = body?.data ?? {};
  console.log(`✔ Token Apify valide — compte : ${user.username ?? user.email ?? 'inconnu'}`);
  return user;
}

async function waitForRun(client, runId, label) {
  const runUrl = `https://console.apify.com/actors/runs/${runId}`;
  console.log(`  Run    : ${runUrl}`);
  let info = null;
  let lastStatus = '';
  let failures = 0;
  for (;;) {
    try {
      info = await client.run(runId).get();
      failures = 0;
    } catch (err) {
      failures++;
      if (failures >= 60) {
        throw new Error(`Impossible de suivre le run ${runId} après 60 tentatives (${err.message}).`);
      }
      console.warn(`  ⚠ Réseau instable (${err.message}) — nouvelle tentative dans 10 s...`);
      await sleep(10000);
      continue;
    }
    if (info.status !== lastStatus) {
      lastStatus = info.status;
      process.stdout.write(`  Statut : ${info.status}\n`);
    }
    if (TERMINAL.has(info.status)) break;
    await sleep(5000);
  }
  if (info.status !== 'SUCCEEDED') {
    throw new Error(`${label} terminé avec le statut ${info.status}. Détails : ${runUrl}`);
  }
  console.log(`  ✔ Terminé (${fmt(info.stats?.durationMillis ? Math.round(info.stats.durationMillis / 1000) : 0)} s)`);
  return info;
}

async function runActor(client, actorId, input, label) {
  console.log(`\n▶ ${label}`);
  console.log(`  Acteur : ${actorId}`);
  const run = await client.actor(actorId).start(input);
  return waitForRun(client, run.id, label);
}

async function fetchDataset(client, datasetId) {
  const items = [];
  const limit = 1000;
  let offset = 0;
  for (;;) {
    const page = await client.dataset(datasetId).listItems({ offset, limit, clean: true });
    const batch = page.items ?? [];
    items.push(...batch);
    offset += batch.length;
    if (batch.length === 0) break;
    const total = typeof page.total === 'number' ? page.total : null;
    if (total !== null ? offset >= total : batch.length < limit) break;
  }
  return items;
}

async function downloadPhotos(jobs, dir) {
  await fs.mkdir(dir, { recursive: true });
  const queue = [...jobs];
  let ok = 0;
  let failed = 0;
  const workers = Array.from({ length: 5 }, async () => {
    while (queue.length) {
      const job = queue.shift();
      try {
        if (existsSync(job.file)) {
          ok++;
          continue;
        }
        const res = await fetch(job.url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length === 0) throw new Error('fichier vide');
        await fs.writeFile(job.file, buf);
        ok++;
      } catch (err) {
        failed++;
        console.warn(`  ⚠ ${path.basename(job.file)} : ${err.message}`);
      }
    }
  });
  await Promise.all(workers);
  return { ok, failed };
}

function buildCsv(posts) {
  const header = [
    'postId',
    'time',
    'url',
    'text',
    'likes',
    'comments',
    'shares',
    'mediaCount',
    'photoFiles',
    'videoUrl',
    'pageName',
  ];
  const lines = [header.join(',')];
  for (const p of posts) {
    lines.push(
      [
        p.postId,
        p.time,
        p.url,
        p.text,
        p.likes,
        p.comments,
        p.shares,
        p.mediaCount,
        p.photoFiles.join(' | '),
        p.videoUrl,
        p.pageName,
      ]
        .map(csvCell)
        .join(',')
    );
  }
  return lines.join('\r\n');
}

function buildGallery(posts, pageUrl) {
  const cards = posts
    .map((p) => {
      const images = p.photoFiles
        .map(
          (f) =>
            `<a href="photos/${escapeHtml(f)}" target="_blank"><img src="photos/${escapeHtml(f)}" loading="lazy" alt=""></a>`
        )
        .join('');
      const text = escapeHtml(p.text ?? '').replace(/\n/g, '<br>');
      return `<article>
  <header>
    <time>${escapeHtml(p.time ?? '')}</time>
    ${p.url ? `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener">Voir sur Facebook ↗</a>` : ''}
  </header>
  <div class="text">${text || '<em>(pas de texte)</em>'}</div>
  <div class="meta">👍 ${fmt(p.likes ?? 0)} · 💬 ${fmt(p.comments ?? 0)} · ↗ ${fmt(p.shares ?? 0)}</div>
  ${images ? `<div class="media">${images}</div>` : ''}
</article>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Archive — ${escapeHtml(pageUrl)}</title>
<style>
  :root { color-scheme: light dark; }
  body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; max-width: 760px; margin: 0 auto; padding: 24px 16px; background: #f5f6f8; color: #1a1a1a; }
  h1 { font-size: 1.3rem; }
  .count { color: #666; margin-bottom: 24px; }
  article { background: #fff; border-radius: 12px; padding: 16px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
  article header { display: flex; justify-content: space-between; gap: 12px; font-size: .85rem; color: #666; margin-bottom: 10px; }
  article header a { color: #1877f2; text-decoration: none; }
  .text { white-space: normal; line-height: 1.5; overflow-wrap: anywhere; }
  .meta { margin-top: 10px; font-size: .85rem; color: #666; }
  .media { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 8px; margin-top: 12px; }
  .media img { width: 100%; height: 160px; object-fit: cover; border-radius: 8px; display: block; }
  @media (prefers-color-scheme: dark) {
    body { background: #111; color: #eee; }
    article { background: #1d1d1f; }
    article header, .meta, .count { color: #999; }
  }
</style>
</head>
<body>
<h1>Archive Facebook — ${escapeHtml(pageUrl)}</h1>
<div class="count">${fmt(posts.length)} posts · généré le ${new Date().toLocaleString('fr-FR')}</div>
${cards}
</body>
</html>`;
}

async function main() {
  const args = parseArgs(process.argv);
  const config = JSON.parse(await fs.readFile(path.join(ROOT, 'config.json'), 'utf8'));
  const outDir = path.resolve(ROOT, config.outputDir || 'data');

  const token = process.env.APIFY_TOKEN?.trim();
  if (!token) {
    fail(
      'Token Apify manquant.\n' +
        '  1. Crée un compte sur https://console.apify.com/sign-up\n' +
        '  2. Copie ton token : https://console.apify.com/settings/integrations\n' +
        '  3. Colle-le dans le fichier .env : APIFY_TOKEN=apify_api_xxxxxxxx'
    );
  }

  const pageUrl = args.url ?? config.pageUrl;
  const maxPosts = Math.max(1, Math.min(10000, Math.floor(args.max ?? config.maxPosts ?? 600)));
  const scrapePagePhotos = args.pagePhotos ?? config.scrapePagePhotos ?? true;
  const downloadPhotosEnabled = args.photos ?? config.downloadPhotos ?? true;
  const maxPagePhotos = Math.max(1, Math.floor(config.maxPagePhotos ?? 600));

  console.log('══════════════════════════════════════════════');
  console.log(' Facebook Scraper — Apify');
  console.log('══════════════════════════════════════════════');
  console.log(` Page        : ${pageUrl}`);
  console.log(` Posts max   : ${fmt(maxPosts)}`);
  console.log(` Photos page : ${scrapePagePhotos ? `oui (max ${fmt(maxPagePhotos)})` : 'non'}`);
  console.log(` Télécharger : ${downloadPhotosEnabled ? 'oui' : 'non'}`);
  console.log(` Dossier     : ${outDir}`);

  await checkToken(token);
  const client = new ApifyClient({ token });
  await fs.mkdir(outDir, { recursive: true });

  // ── 1. Posts ────────────────────────────────────────────────
  let postsRun;
  if (args.runId) {
    console.log(`\n▶ Reprise du run existant`);
    postsRun = await waitForRun(client, args.runId, 'Scraping des posts (reprise)');
  } else {
    postsRun = await runActor(
      client,
      ACTOR_POSTS,
      { startUrls: [{ url: pageUrl }], resultsLimit: maxPosts, captionText: false },
      'Scraping des posts'
    );
  }
  const rawPosts = await fetchDataset(client, postsRun.defaultDatasetId);
  console.log(`  → ${fmt(rawPosts.length)} posts récupérés`);

  const photoJobs = [];
  const posts = rawPosts
    .map((item) => {
      const photos = mediaPhotos(item);
      const postId = slug(item.postId ?? item.id ?? 'post', 'post');
      const files = photos.map((photo, i) => {
        const file = `photo-${datePrefix(item.time)}_${postId}_${i + 1}.${extFromUrl(photo.url)}`;
        photoJobs.push({ url: photo.url, file: path.join(outDir, 'photos', file) });
        return file;
      });
      return {
        postId: item.postId ?? item.id ?? null,
        time: item.time ?? null,
        url: item.url ?? item.topLevelUrl ?? null,
        text: item.text ?? '',
        likes: item.likes ?? 0,
        comments: item.comments ?? 0,
        shares: item.shares ?? 0,
        mediaCount: (item.media ?? []).length,
        photoFiles: files,
        videoUrl: item.videoUrl ?? item.video?.url ?? null,
        pageName: item.pageName ?? null,
        raw: item,
      };
    })
    .sort((a, b) => String(b.time ?? '').localeCompare(String(a.time ?? '')));

  await fs.writeFile(path.join(outDir, 'posts.json'), JSON.stringify(posts, null, 2), 'utf8');
  await fs.writeFile(path.join(outDir, 'posts.csv'), buildCsv(posts), 'utf8');

  const textes = posts
    .map((p) => `===== [${p.time ?? '?'}] ${p.url ?? ''}\n${p.text || '(pas de texte)'}\n`)
    .join('\n');
  await fs.writeFile(path.join(outDir, 'textes.txt'), textes, 'utf8');

  // ── 2. Photos de la page (onglet Photos) ────────────────────
  let pagePhotosRun = null;
  let pagePhotos = [];
  if (scrapePagePhotos) {
    try {
      if (args.pagePhotosRunId) {
        console.log('\n▶ Reprise du run photos de page existant');
        pagePhotosRun = await waitForRun(client, args.pagePhotosRunId, 'Scraping des photos de la page (reprise)');
      } else {
        pagePhotosRun = await runActor(
          client,
          ACTOR_PHOTOS,
          { startUrls: [{ url: pageUrl }], resultsLimit: maxPagePhotos },
          'Scraping des photos de la page'
        );
      }
      const rawPagePhotos = await fetchDataset(client, pagePhotosRun.defaultDatasetId);
      console.log(`  → ${fmt(rawPagePhotos.length)} photos de page récupérées`);

      const pagePhotoJobs = [];
      pagePhotos = rawPagePhotos.map((item, i) => {
        const url = item.image ?? item.thumbnail ?? null;
        const file = url ? `page-photo-${String(i + 1).padStart(4, '0')}.${extFromUrl(url)}` : null;
        if (file) pagePhotoJobs.push({ url, file: path.join(outDir, 'page-photos', file) });
        return { ...item, localFile: file };
      });

      await fs.writeFile(path.join(outDir, 'page-photos.json'), JSON.stringify(pagePhotos, null, 2), 'utf8');
      if (downloadPhotosEnabled) {
        console.log(`\n▶ Téléchargement de ${fmt(pagePhotoJobs.length)} photos de page...`);
        const r = await downloadPhotos(pagePhotoJobs, path.join(outDir, 'page-photos'));
        console.log(`  ✔ ${fmt(r.ok)} téléchargées, ${fmt(r.failed)} échecs`);
      }
    } catch (err) {
      console.warn(`\n⚠ Photos de la page ignorées : ${err.message}`);
    }
  }

  // ── 3. Téléchargement des photos des posts ──────────────────
  let downloadResult = { ok: 0, failed: 0 };
  if (downloadPhotosEnabled) {
    console.log(`\n▶ Téléchargement de ${fmt(photoJobs.length)} photos de posts...`);
    downloadResult = await downloadPhotos(photoJobs, path.join(outDir, 'photos'));
    console.log(`  ✔ ${fmt(downloadResult.ok)} téléchargées, ${fmt(downloadResult.failed)} échecs`);
  }

  // ── 4. Galerie HTML + résumé ────────────────────────────────
  await fs.writeFile(path.join(outDir, 'gallery.html'), buildGallery(posts, pageUrl), 'utf8');

  const summary = {
    pageUrl,
    scrapedAt: new Date().toISOString(),
    maxPostsRequested: maxPosts,
    posts: {
      count: posts.length,
      runId: postsRun.id,
      datasetId: postsRun.defaultDatasetId,
      consoleUrl: `https://console.apify.com/actors/runs/${postsRun.id}`,
    },
    pagePhotos: pagePhotosRun
      ? {
          count: pagePhotos.length,
          runId: pagePhotosRun.id,
          datasetId: pagePhotosRun.defaultDatasetId,
          consoleUrl: `https://console.apify.com/actors/runs/${pagePhotosRun.id}`,
        }
      : null,
    photosDownloaded: downloadResult.ok,
    photosFailed: downloadResult.failed,
    estimatedCostUsd: Number(((posts.length * 5) / 1000 + (pagePhotos.length * 1.1) / 1000).toFixed(3)),
    pricingNote:
      'Estimation sur le plan gratuit Apify (5 $ / 1000 posts, 1,10 $ / 1000 photos). Le plan Starter réduit le coût des posts à 4 $ / 1000.',
  };
  await fs.writeFile(path.join(outDir, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');

  console.log('\n══════════════════════════════════════════════');
  console.log(' ✔ Scraping terminé');
  console.log('══════════════════════════════════════════════');
  console.log(` Posts            : ${fmt(posts.length)}`);
  if (scrapePagePhotos) console.log(` Photos de page   : ${fmt(pagePhotos.length)}`);
  console.log(` Photos téléchargées : ${fmt(downloadResult.ok)} (${fmt(downloadResult.failed)} échecs)`);
  console.log(` Coût estimé      : ~${summary.estimatedCostUsd.toFixed(2)} $`);
  console.log('\n Fichiers :');
  console.log(`  ${path.join(outDir, 'posts.json')}`);
  console.log(`  ${path.join(outDir, 'posts.csv')}`);
  console.log(`  ${path.join(outDir, 'textes.txt')}`);
  console.log(`  ${path.join(outDir, 'gallery.html')}  ← ouvre cette galerie dans ton navigateur`);
  console.log(`  ${path.join(outDir, 'photos')}`);
  console.log(`  ${path.join(outDir, 'summary.json')}`);
}

main().catch((err) => fail(err.message));
