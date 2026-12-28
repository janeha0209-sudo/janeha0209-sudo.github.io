const fs=require('node:fs');
fs.cpSync('static','dist',{recursive:true});fs.copyFileSync('app/globals.css','dist/style.css');
require('esbuild').buildSync({entryPoints:['client.tsx'],outfile:'dist/main.js',bundle:true,minify:true,format:'esm',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'}})

const revision = process.env.WORKERS_CI_COMMIT_SHA || require('node:child_process').execSync('git rev-parse HEAD 2>/dev/null || true',{encoding:'utf8'}).trim();
if (/^[0-9a-f]{40}$/i.test(revision)) {
  const page = 'dist/index.html';
  fs.writeFileSync(page, fs.readFileSync(page,'utf8').replace('</head>', '<meta name="revision" content="'+revision+'"></head>'));
}
