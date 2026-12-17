-- Contenu de départ repris de la maquette v1 (fictif, à remplacer depuis l'admin).

insert into public.parametres (cle, valeur) values
('paroisse', jsonb_build_object(
  'nom', 'Paroisse Saint Joachim',
  'lieu', 'Angré Extension',
  'diocese', 'Archidiocèse d''Abidjan',
  'adresse', 'Angré Extension, Cocody, Abidjan',
  'reperes', '[repères à compléter]',
  'secretariat', 'Mardi au samedi, 9 h à 12 h et 15 h à 18 h',
  'telephone', '+225 27 22 38 11 66',
  'email', 'paroissesaintjoachim@gmail.com',
  'lien_itineraire', '',
  'latitude', '',
  'longitude', '',
  'facebook', '',
  'whatsapp', '',
  'youtube', ''
)),
('accueil', jsonb_build_object(
  'theme_label', 'Thème de l''année pastorale 2026-2027',
  'titre', 'Une famille de Dieu au service de tous',
  'citation', '« Là où deux ou trois sont réunis en mon nom, je suis au milieu d''eux. » (Mt 18, 20)',
  'image_chemin', ''
)),
('cure', jsonb_build_object(
  'texte', '« Bien chers paroissiens, l''Avent nous remet en marche. Prenons le temps de la prière, du pardon et du service des plus petits. Que chaque famille trouve ici une maison ouverte, et que notre communauté soit, à Angré, un signe d''espérance. »',
  'nom', 'Père [Nom du curé]',
  'fonction', 'Curé de la paroisse Saint Joachim',
  'image_chemin', ''
)),
('saint', jsonb_build_object(
  'texte', 'Époux de sainte Anne et père de la Vierge Marie, saint Joachim est honoré comme modèle de foi patiente et de fidélité familiale. La tradition le montre portant des colombes, offrande des humbles au Temple.',
  'fete', 'Fête de saint Joachim et sainte Anne : 26 juillet (date de la fête patronale à confirmer).'
)),
('don', jsonb_build_object(
  'texte', 'Par mobile money ou virement. Les numéros officiels sont validés par le trésorier de la paroisse.',
  'usage_1', 'Entretien de l''église et des salles, électricité, sonorisation.',
  'usage_2', 'Œuvres sociales : visites aux malades, aide aux familles en difficulté.',
  'usage_3', 'Formation des jeunes, des catéchistes et des mouvements.',
  'moyens', '[]'::jsonb
));

insert into public.infos_flash (message, ordre) values
('Dimanche prochain, une seule messe à 9 h, suivie de l''assemblée générale de la paroisse.', 1),
('Le secrétariat sera fermé le lundi 7 décembre. Merci de votre compréhension.', 2);

with g as (
  insert into public.horaire_groupes (titre, sous_titre, jours, ordre) values
  ('Lundi au vendredi', 'Église paroissiale', '{1,2,3,4,5}', 1),
  ('Samedi', 'Église paroissiale', '{6}', 2),
  ('Dimanche', 'Église paroissiale', '{0}', 3),
  ('Confessions et adoration', 'Sur place, sans rendez-vous', '{}', 4)
  returning id, titre
)
insert into public.horaires (groupe_id, heure, libelle, description, est_messe, ordre)
select g.id, v.heure::time, v.libelle, v.description, v.est_messe, v.ordre
from g join (values
  ('Lundi au vendredi', '06:30', null, 'Messe du matin', true, 1),
  ('Lundi au vendredi', '18:30', null, 'Messe du soir', true, 2),
  ('Samedi', '06:30', null, 'Messe du matin', true, 1),
  ('Samedi', '18:30', null, 'Messe anticipée du dimanche', true, 2),
  ('Dimanche', '06:30', null, '1re messe', true, 1),
  ('Dimanche', '08:30', null, 'Messe des familles', true, 2),
  ('Dimanche', '10:30', null, 'Messe des jeunes', true, 3),
  ('Dimanche', '18:00', null, 'Messe du soir', true, 4),
  ('Confessions et adoration', null, 'Jeudi', '17 h 00 · adoration', false, 1),
  ('Confessions et adoration', null, 'Samedi', '9 h 00 à 11 h 00 · confessions', false, 2),
  ('Confessions et adoration', null, 'Vendredi', '18 h 00 · chemin de croix (Carême)', false, 3)
) as v(groupe, heure, libelle, description, est_messe, ordre) on v.groupe = g.titre;

insert into public.annonces (titre, texte, etiquette, date_fin, ordre) values
('Inscriptions au catéchisme', 'Le secrétariat reçoit les inscriptions du mardi au samedi, de 9 h à 12 h.', 'Annonce · jusqu''au 13 déc.', null, 1),
('Quête impérée pour le séminaire', 'Les quêtes de dimanche seront reversées au grand séminaire.', 'Annonce', null, 2),
('Baptêmes du mois de décembre', 'Préparation des parents le samedi 12 décembre à 15 h.', 'Carnet', null, 3);

insert into public.articles (slug, titre, resume, contenu, categorie, date_publication, publie, a_la_une) values
('ouverture-annee-liturgique-avent', 'Ouverture de l''année liturgique : la paroisse entre dans l''Avent',
 'La messe du premier dimanche de l''Avent a réuni les mouvements autour de la couronne. Retour sur la célébration et le programme des quatre semaines.',
 E'La messe du premier dimanche de l''Avent a réuni les mouvements autour de la couronne.\n\nCe texte est un exemple : remplacez-le depuis l''espace d''administration.',
 'Vie paroissiale', '2026-11-29', true, true);

insert into public.evenements (titre, debut, lieu) values
('Récollection de l''Avent des mouvements', '2026-12-05 08:30:00+00', 'Salle paroissiale'),
('Journée de la jeunesse (OPPJ)', '2026-12-12 14:00:00+00', 'Cour de la paroisse'),
('Veillée et messe de la Nativité', '2026-12-24 20:00:00+00', 'Église paroissiale');

insert into public.mouvements (slug, nom, sous_titre, horaire, ordre) values
('oppj', 'OPPJ', 'Office paroissial des jeunes', 'Dimanche 15 h', 1),
('jec', 'JEC', 'Jeunesse étudiante catholique', 'Samedi 16 h', 2),
('chorales', 'Chorales', 'Animation des messes du dimanche', null, 3),
('groupes-de-priere', 'Groupes de prière', 'Chapelet et adoration', 'Jeudi 17 h', 4),
('ceb', 'CEB', 'Communautés ecclésiales de base', null, 5);

insert into public.pages (slug, titre, introduction, contenu) values
('la-paroisse', 'La paroisse', 'Paroisse catholique Saint Joachim d''Angré Extension, archidiocèse d''Abidjan.',
 E'## Notre histoire\n\nTexte à compléter depuis l''espace d''administration.\n\n## L''équipe pastorale\n\nTexte à compléter.'),
('sacrements', 'Sacrements', 'Baptême, première communion, confirmation, mariage, onction des malades, funérailles.',
 E'## Baptême\n\nConditions et préparation à compléter.\n\n## Mariage\n\nPrenez contact avec le secrétariat au moins six mois avant la date souhaitée (à confirmer).\n\n## Funérailles\n\nContactez le secrétariat.'),
('prier-saint-joachim', 'Prier saint Joachim', 'Prière à notre saint patron.', E'Texte de la prière à compléter depuis l''espace d''administration.'),
('mentions-legales', 'Mentions légales', null, E'## Éditeur\n\nParoisse Saint Joachim d''Angré Extension, Cocody, Abidjan.\n\n## Hébergement\n\nÀ compléter.'),
('confidentialite', 'Confidentialité', null,
 E'## Données collectées\n\nLe formulaire d''intention de messe enregistre votre nom, votre téléphone, votre e-mail (facultatif) et votre intention. Ces informations servent uniquement au secrétariat de la paroisse.\n\n## Conservation\n\nLes demandes traitées peuvent être supprimées à tout moment par le secrétariat.\n\n## Contact\n\nPour toute demande, écrivez à la paroisse.');
