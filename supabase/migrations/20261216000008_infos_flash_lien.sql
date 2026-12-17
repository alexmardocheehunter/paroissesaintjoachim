-- Lien facultatif sur une info flash (ex. renvoyer vers le programme d'un événement).
alter table public.infos_flash
  add column if not exists lien text
  check (lien is null or (lien ~ '^(/[A-Za-z0-9/_-]*|https://[^[:space:]<>"'']+)$' and lien not like '//%'));
