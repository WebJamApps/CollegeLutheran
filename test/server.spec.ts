import {
  describe, it, expect, beforeAll, afterAll, vi,
} from 'vitest';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import app from '../server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe('server.mjs', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => resolve());
    });
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('sets Cross-Origin-Opener-Policy: same-origin-allow-popups on every response', async () => {
    const res = await fetch(`${baseUrl}/any-path`);
    expect(res.headers.get('cross-origin-opener-policy')).toBe('same-origin-allow-popups');
  });

  it('sets the COOP header on the root path as well', async () => {
    const res = await fetch(`${baseUrl}/`);
    expect(res.headers.get('cross-origin-opener-policy')).toBe('same-origin-allow-popups');
  });

  it('sets Cache-Control: no-store on the root path', async () => {
    const res = await fetch(`${baseUrl}/`);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('sets Cache-Control: no-store on an arbitrary SPA route', async () => {
    const res = await fetch(`${baseUrl}/any-path`);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('sets Cache-Control: public, max-age=31536000, immutable on a hashed asset file', async () => {
    const assetsDir = path.join(__dirname, '..', 'dist', 'assets');
    const [assetFile] = readdirSync(assetsDir);
    const res = await fetch(`${baseUrl}/assets/${assetFile}`);
    const cacheControl = res.headers.get('cache-control');
    expect(cacheControl).toContain('max-age=31536000');
    expect(cacheControl).toContain('immutable');
  });

  // The direct requests in "Checking the Offering links", with redirects not followed.
  describe('printed giving addresses', () => {
    const redirects = [
      ...['/giving', '/giving/', '/Giving', '/Giving/', '/onlinegiving', '/onlinegiving/', '/OnlineGiving', '/OnlineGiving/']
        .map((address) => [address, '/offering']),
      ['/giving?source=bulletin', '/offering?source=bulletin'],
      ['/onlinegiving?source=a%20b&source=c', '/offering?source=a%20b&source=c'],
      // A fragment never reaches the server; the browser carries it across the redirect.
      ['/giving?source=bulletin#form', '/offering?source=bulletin'],
    ];

    (['GET', 'HEAD'] as const).forEach((method) => {
      it.each(redirects)(`${method} %s sends a permanent redirect to %s`, async (address, location) => {
        const res = await fetch(`${baseUrl}${address}`, { method, redirect: 'manual' });
        expect(res.status).toBe(301);
        expect(res.headers.get('location')).toBe(location);
        // Sent after the response header middleware.
        expect(res.headers.get('cross-origin-opener-policy')).toBe('same-origin-allow-popups');
      });
    });

    it('serves /offering without a redirect', async () => {
      const res = await fetch(`${baseUrl}/offering`, { redirect: 'manual' });
      expect(res.status).toBe(200);
      expect(res.headers.get('location')).toBeNull();
    });

    it.each(['/giving-extra', '/giving/extra', '/planned-giving'])('does not redirect %s', async (address) => {
      const res = await fetch(`${baseUrl}${address}`, { redirect: 'manual' });
      expect(res.status).toBe(200);
      expect(res.headers.get('location')).toBeNull();
    });
  });
});

describe('server.mjs in production', () => {
  let server: Server;
  let port: number;

  beforeAll(async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.resetModules();
    const { default: productionApp } = await import('../server.mjs');
    await new Promise<void>((resolve) => {
      server = productionApp.listen(0, () => resolve());
    });
    ({ port } = server.address() as AddressInfo);
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('upgrades a plain HTTP visit to a printed address to HTTPS first', async () => {
    const res = await fetch(`http://127.0.0.1:${port}/giving?source=bulletin`, { redirect: 'manual' });
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe(`https://127.0.0.1:${port}/giving?source=bulletin`);
  });

  it('then sends the HTTPS visit to /offering', async () => {
    const res = await fetch(`http://127.0.0.1:${port}/giving?source=bulletin`, {
      redirect: 'manual',
      headers: { 'x-forwarded-proto': 'https' },
    });
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('/offering?source=bulletin');
  });
});
