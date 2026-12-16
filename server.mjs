import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express from 'express';
import enforce from 'express-sslify';
import offeringRoutes from './src/App/offeringRoutes.json' with { type: 'json' };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

if (process.env.NODE_ENV === 'production') app.use(enforce.HTTPS({ trustProtoHeader: true }));

app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), browsing-topics=(), interest-cohort=(), unload=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});

// Printed church materials carry the former giving addresses, so they stay forever. Express routes
// ignore case and a trailing slash by default and answer HEAD with this GET handler. The query is
// copied from the raw URL so it reaches the Offering page exactly as printed.
app.get(offeringRoutes.oldAddresses, (request, response) => {
  const queryStart = request.originalUrl.indexOf('?');
  const query = queryStart === -1 ? '' : request.originalUrl.slice(queryStart);
  response.redirect(301, `${offeringRoutes.destination}${query}`);
});

const distDir = path.normalize(path.join(__dirname, 'dist'));

app.use('/assets', express.static(path.join(distDir, 'assets'), {
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  },
}));

app.use(express.static(distDir, {
  setHeaders: (res, filePath) => {
    res.setHeader('Cache-Control', filePath.endsWith('.html') ? 'no-store' : 'no-cache');
  },
}));

app.get('/*path', (_request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.sendFile(path.join(distDir, 'index.html'));
});

const isMain = import.meta.url === pathToFileURL(process.argv[1] || '').href;
if (isMain) {
  const port = Number(process.env.PORT);
  app.listen(port, () => {
    console.log(`Magic happens on port ${port}`); // eslint-disable-line no-console
  });
}

export default app;
