#!/usr/bin/env node
// Génère les versions du jeu à partir de index.html.
//   node scripts/build.js android            -> www/            (AdMob en mode TEST)
//   node scripts/build.js android --release  -> www/            (AdMob avec vos identifiants de PRODUCTION)
//   node scripts/build.js crazygames         -> dist/crazygames/ (SDK CrazyGames)
//   node scripts/build.js web                -> dist/web/        (sans publicité)
const fs = require('fs');
const path = require('path');

const target = process.argv[2];
const release = process.argv.includes('--release');
if (!['android', 'crazygames', 'web'].includes(target)) {
  console.error('Usage : node scripts/build.js <android|crazygames|web> [--release]');
  process.exit(1);
}
const root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

if (!/PLATFORM:'auto'/.test(html)) throw new Error("PLATFORM:'auto' introuvable dans index.html");
html = html.replace(/PLATFORM:'auto'/, `PLATFORM:'${target}'`);

if (target === 'android') {
  if (release) {
    const prod = html.match(/prod:\{[\s\S]*?\}/)[0];
    if (/X{6,}/.test(prod)) {
      console.error("ERREUR : renseignez vos identifiants AdMob de production dans CONFIG.ADMOB.prod (index.html) avant --release.");
      process.exit(1);
    }
    html = html.replace(/testing:true/, 'testing:false');
  } else {
    console.log('Mode TEST AdMob (identifiants de test Google).');
  }
}

const out = target === 'android' ? path.join(root, 'www') : path.join(root, 'dist', target);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
if (target === 'android') {
  fs.copyFileSync(path.join(root, 'privacy.html'), path.join(out, 'privacy.html'));
}
console.log(`OK : ${path.relative(root, out)}/index.html (${(html.length / 1024).toFixed(1)} Ko, plateforme = ${target}${release ? ', release' : ''})`);
