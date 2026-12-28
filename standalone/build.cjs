const fs=require('node:fs');
fs.cpSync('static','dist',{recursive:true});fs.copyFileSync('app/globals.css','dist/style.css');
require('esbuild').buildSync({entryPoints:['client.tsx'],outfile:'dist/main.js',bundle:true,minify:true,format:'esm',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'}})
