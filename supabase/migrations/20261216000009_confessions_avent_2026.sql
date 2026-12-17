-- Actualité « Confessions de l'Avent 2026 » (affiche du doyenné) et bandeau d'infos jusqu'au 21 décembre.
insert into public.articles (slug, titre, resume, contenu, categorie, auteur, image_chemin, date_publication, publie, a_la_une)
values (
  'confessions-de-l-avent-2026',
  'Confessions de l''Avent 2026 dans le doyenné',
  'Du 14 au 21 décembre, les paroisses du doyenné Mgr Blaise Anoh accueillent tour à tour les confessions de l''Avent. À Saint Joachim, c''est le mercredi 16 décembre.',
  $txt$Pour se préparer à Noël, les paroisses du doyenné Mgr Blaise Anoh organisent les confessions de l'Avent, chacune à son tour.

## Le programme

- **Lundi 14 décembre :** paroisse Saint Jean-Paul II
- **Mardi 15 décembre :** paroisse Saint Ambroise du Jubilé
- **Mercredi 16 décembre :** paroisse Saint Joachim
- **Jeudi 17 décembre :** paroisse Saint Ignace de Loyola
- **Vendredi 18 décembre :** paroisse Notre-Dame de la Nativité
- **Lundi 21 décembre :** paroisse Sainte Dorothée

L'affiche n'indique pas les horaires : renseignez-vous auprès de la paroisse du jour.

« Laissez-vous réconcilier avec Dieu » (2 Co 5, 20)$txt$,
  'Vie paroissiale', 'Paroisse Saint Joachim', '/photos/confessions-avent-2026/01.jpg', '2026-12-16', true, true
) on conflict do nothing;

insert into public.infos_flash (message, lien, date_fin, ordre, actif) values
  ('Aujourd''hui, mercredi 16 décembre : confessions de l''Avent à Saint Joachim.', '/actualites/confessions-de-l-avent-2026', '2026-12-16', 0, true),
  ('Confessions de l''Avent dans le doyenné jusqu''au lundi 21 décembre.', '/actualites/confessions-de-l-avent-2026', '2026-12-21', 1, true);
