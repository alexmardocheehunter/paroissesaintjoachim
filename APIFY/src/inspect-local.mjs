#!/usr/bin/env node
/** Inspection locale des résultats déjà téléchargés (sans réseau). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const countFiles = (dir) => {
  try {
    return fs.readdirSync(path.join(DATA, dir)).length;
  } catch {
    return 0;
  }
};

const posts = readJson('posts.json');
const pagePhotos = fs.existsSync(path.join(DATA, 'page-photos.json')) ? readJson('page-photos.json') : [];
const times = posts.map((p) => p.time).filter(Boolean).sort();
const withPhotos = posts.filter((p) => p.photoFiles?.length).length;
const totalPhotoRefs = posts.reduce((n, p) => n + (p.photoFiles?.length || 0), 0);
const errors = posts.filter((p) => p.raw?.error).length;
const emptyText = posts.filter((p) => !p.text?.trim()).length;
const uniqueIds = new Set(posts.map((p) => p.postId).filter(Boolean)).size;

console.log(
  JSON.stringify(
    {
      posts: posts.length,
      uniquePostIds: uniqueIds,
      errors,
      emptyText,
      withPhotos,
      totalPhotoRefs,
      oldest: times[0] ?? null,
      newest: times[times.length - 1] ?? null,
      pagePhotosJson: pagePhotos.length,
      photosFolderFiles: countFiles('photos'),
      pagePhotosFolderFiles: countFiles('page-photos'),
      sampleText: (posts[0]?.text ?? '').slice(0, 160),
      samplePageName: posts[0]?.pageName ?? null,
    },
    null,
    2
  )
);
