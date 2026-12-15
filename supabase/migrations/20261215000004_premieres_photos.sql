-- Premières photos de la paroisse (fichiers dans public/photos, servis par le site).
-- Date d'album facultative : elle n'est pas toujours connue.
alter table public.albums alter column date_evenement drop not null, alter column date_evenement drop default;

insert into public.albums (slug, titre, date_evenement, cree_le) values ('anniversaire-natifs-avril-2026', 'Anniversaire des natifs du mois d''avril 2026', null, now() + interval '0 seconds');
insert into public.photos (album_id, chemin, largeur, hauteur, ordre) values
  ((select id from public.albums where slug = 'anniversaire-natifs-avril-2026'), '/photos/anniversaire-natifs-avril-2026/01.jpg', 1280, 720, 1);
insert into public.albums (slug, titre, date_evenement, cree_le) values ('mille-ave-2026', 'Mille Ave 2026', null, now() + interval '1 seconds');
insert into public.photos (album_id, chemin, largeur, hauteur, ordre) values
  ((select id from public.albums where slug = 'mille-ave-2026'), '/photos/mille-ave-2026/01.jpg', 1080, 810, 1);
insert into public.albums (slug, titre, date_evenement, cree_le) values ('action-de-grace-confirmes-2026', 'Messe d''action de grâce des confirmés 2026', null, now() + interval '2 seconds');
insert into public.photos (album_id, chemin, largeur, hauteur, ordre) values
  ((select id from public.albums where slug = 'action-de-grace-confirmes-2026'), '/photos/action-de-grace-confirmes-2026/01.jpg', 1080, 607, 1);
insert into public.albums (slug, titre, date_evenement, cree_le) values ('bapteme-jeunes-adultes-2026', 'Baptême des jeunes et adultes 2026', null, now() + interval '3 seconds');
insert into public.photos (album_id, chemin, largeur, hauteur, ordre) values
  ((select id from public.albums where slug = 'bapteme-jeunes-adultes-2026'), '/photos/bapteme-jeunes-adultes-2026/01.jpg', 1080, 810, 1),
  ((select id from public.albums where slug = 'bapteme-jeunes-adultes-2026'), '/photos/bapteme-jeunes-adultes-2026/02.jpg', 1080, 810, 2);
insert into public.albums (slug, titre, date_evenement, cree_le) values ('messes-et-vie-paroissiale', 'Messes et vie paroissiale', null, now() + interval '4 seconds');
insert into public.photos (album_id, chemin, largeur, hauteur, ordre) values
  ((select id from public.albums where slug = 'messes-et-vie-paroissiale'), '/photos/messes-et-vie-paroissiale/01.jpg', 2000, 1333, 1),
  ((select id from public.albums where slug = 'messes-et-vie-paroissiale'), '/photos/messes-et-vie-paroissiale/02.jpg', 2000, 1333, 2),
  ((select id from public.albums where slug = 'messes-et-vie-paroissiale'), '/photos/messes-et-vie-paroissiale/03.jpg', 1280, 853, 3),
  ((select id from public.albums where slug = 'messes-et-vie-paroissiale'), '/photos/messes-et-vie-paroissiale/04.jpg', 1280, 853, 4),
  ((select id from public.albums where slug = 'messes-et-vie-paroissiale'), '/photos/messes-et-vie-paroissiale/05.jpg', 1280, 853, 5),
  ((select id from public.albums where slug = 'messes-et-vie-paroissiale'), '/photos/messes-et-vie-paroissiale/06.jpg', 1280, 853, 6),
  ((select id from public.albums where slug = 'messes-et-vie-paroissiale'), '/photos/messes-et-vie-paroissiale/07.jpg', 1280, 853, 7),
  ((select id from public.albums where slug = 'messes-et-vie-paroissiale'), '/photos/messes-et-vie-paroissiale/08.jpg', 2000, 1333, 8),
  ((select id from public.albums where slug = 'messes-et-vie-paroissiale'), '/photos/messes-et-vie-paroissiale/09.jpg', 853, 1280, 9),
  ((select id from public.albums where slug = 'messes-et-vie-paroissiale'), '/photos/messes-et-vie-paroissiale/10.jpg', 853, 1280, 10),
  ((select id from public.albums where slug = 'messes-et-vie-paroissiale'), '/photos/messes-et-vie-paroissiale/11.jpg', 1333, 2000, 11);

update public.albums a set couverture_id = p.id from public.photos p
where p.album_id = a.id and p.ordre = 1;

update public.parametres set valeur = valeur || jsonb_build_object('image_chemin', '/photos/messes-et-vie-paroissiale/02.jpg'), mis_a_jour = now()
where cle = 'accueil';

update public.mouvements set image_chemin = '/photos/messes-et-vie-paroissiale/07.jpg' where slug = 'ceb';
insert into public.mouvements (slug, nom, sous_titre, image_chemin, ordre) values
('legio-mariae', 'Legio Mariae', 'Légion de Marie', '/photos/messes-et-vie-paroissiale/06.jpg', 6),
('lecteurs', 'Lecteurs', 'Service de la Parole pendant les messes', '/photos/messes-et-vie-paroissiale/05.jpg', 7)
on conflict (slug) do nothing;

-- La photo de l'accueil passe en fin d'album pour ne pas apparaître deux fois sur la page d'accueil.
update public.photos set ordre = 12 where chemin = '/photos/messes-et-vie-paroissiale/02.jpg';
