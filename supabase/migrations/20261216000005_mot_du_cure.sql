-- Mot du curé (proposition à faire valider par le curé) et portrait.
update public.parametres set valeur = valeur || jsonb_build_object(
 'texte', '« Bien chers paroissiens, bienvenue sur le site de notre paroisse. En ce temps de l''Avent, préparons nos cœurs à accueillir le Christ qui vient. Que ce site nous aide à mieux vivre ensemble : connaître les horaires, suivre la vie de nos mouvements, partager nos joies en images. Ensemble, soyons une famille de Dieu au service de tous. Joyeux et saint Noël à chacun ! »',
 'nom', 'Votre curé',
 'image_chemin', '/photos/messes-et-vie-paroissiale/11.jpg'), mis_a_jour = now()
where cle = 'cure';
