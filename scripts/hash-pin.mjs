// Génère l'empreinte scrypt d'un code PIN admin.
// Usage : npm run pin:hash -- 12345678
import { scryptSync, randomBytes } from 'node:crypto'

const pin = process.argv[2]
if (!pin || !/^\d{6,12}$/.test(pin)) {
  console.error('Donnez un PIN de 6 à 12 chiffres : npm run pin:hash -- 12345678')
  process.exit(1)
}
const N = 16384, r = 8, p = 1
const sel = randomBytes(16)
const empreinte = scryptSync(pin, sel, 32, { N, r, p })
console.log(`scrypt:${N}:${r}:${p}:${sel.toString("base64url")}:${empreinte.toString("base64url")}`)
