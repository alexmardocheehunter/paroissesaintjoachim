-- Le serveur (clé secrète = rôle service_role) doit pouvoir lire et écrire toutes les tables :
-- sans ces droits, l'admin et la synchronisation Facebook échouent (« permission denied »).
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
