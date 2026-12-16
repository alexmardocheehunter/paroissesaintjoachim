#!/usr/bin/env node
/**
 * Affiche le statut d'un run Apify, ou la liste des derniers runs.
 * Usage :
 *   node --env-file=.env src/run-status.mjs <runId>
 *   node --env-file=.env src/run-status.mjs --recent
 */
const token = process.env.APIFY_TOKEN?.trim();
const arg = process.argv[2];
if (!token) {
  console.error('Token manquant dans .env');
  process.exit(1);
}

if (!arg || arg === '--recent') {
  const res = await fetch(
    `https://api.apify.com/v2/actor-runs?token=${encodeURIComponent(token)}&desc=1&limit=10`
  );
  if (!res.ok) {
    console.error(`Erreur HTTP ${res.status}`);
    process.exit(1);
  }
  const { data } = await res.json();
  for (const r of data.items ?? []) {
    console.log(
      [
        r.id,
        r.status.padEnd(10),
        `actor=${r.actId}`,
        `started=${r.startedAt}`,
        `finished=${r.finishedAt ?? '-'}`,
        `dataset=${r.defaultDatasetId ?? '-'}`,
      ].join('  ')
    );
  }
  process.exit(0);
}

const res = await fetch(`https://api.apify.com/v2/actor-runs/${arg}?token=${encodeURIComponent(token)}`);
if (!res.ok) {
  console.error(`Erreur HTTP ${res.status}`);
  process.exit(1);
}
const { data } = await res.json();
console.log(
  JSON.stringify(
    {
      id: data.id,
      status: data.status,
      actId: data.actId,
      startedAt: data.startedAt,
      finishedAt: data.finishedAt,
      defaultDatasetId: data.defaultDatasetId,
      stats: data.stats
        ? {
            durationMillis: data.stats.durationMillis,
            computeUnits: data.stats.computeUnits,
            resultCount: data.stats.resultCount,
          }
        : null,
      consoleUrl: `https://console.apify.com/actors/runs/${data.id}`,
    },
    null,
    2
  )
);

if (data.defaultDatasetId) {
  const ds = await fetch(
    `https://api.apify.com/v2/datasets/${data.defaultDatasetId}?token=${encodeURIComponent(token)}`
  );
  if (ds.ok) {
    const d = (await ds.json()).data;
    console.log(`Dataset : ${d.itemCount} éléments — https://console.apify.com/storage/datasets/${d.id}`);
  }
}
