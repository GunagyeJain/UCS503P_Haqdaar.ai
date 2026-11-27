// Vercel serverless function: every request is rewritten here (see vercel.json) and handled by
// the Nest application, bundled into build/serverless.cjs by `npm run build:vercel`.
const path = require('node:path');

process.env.HAQDAAR_MIGRATIONS_DIR ??= path.join(__dirname, '..', 'db', 'migrations');
module.exports = require('../build/serverless.cjs').default;
