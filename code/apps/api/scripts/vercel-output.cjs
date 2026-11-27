// Vercel needs a non-empty static output folder even though every request goes to the
// serverless function (api/index.js). Keep crawlers off the API.
const fs = require('node:fs');
fs.mkdirSync('public', { recursive: true });
fs.writeFileSync('public/robots.txt', 'User-agent: *\nDisallow: /\n');
