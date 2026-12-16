#!/usr/bin/env node
/**
 * Vérifie le token Apify et affiche le compte connecté.
 * Usage : npm run check
 */
const token = process.env.APIFY_TOKEN?.trim();

if (!token) {
  console.error(
    '\n✖ Token Apify manquant.\n' +
      '  1. Crée un compte : https://console.apify.com/sign-up\n' +
      '  2. Copie ton token : https://console.apify.com/settings/integrations\n' +
      '  3. Colle-le dans .env : APIFY_TOKEN=apify_api_xxxxxxxx\n'
  );
  process.exit(1);
}

const res = await fetch(`https://api.apify.com/v2/users/me?token=${encodeURIComponent(token)}`);
if (!res.ok) {
  console.error(`\n✖ Token invalide ou erreur API (HTTP ${res.status}).\n`);
  process.exit(1);
}

const { data } = await res.json();
console.log('✔ Token Apify valide');
console.log(`  Compte : ${data.username ?? '(inconnu)'}`);
if (data.email) console.log(`  Email  : ${data.email}`);
if (data.plan?.id) console.log(`  Plan   : ${data.plan.id}`);
console.log('\nTu peux lancer : npm run scrape');
