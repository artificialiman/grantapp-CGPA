// Builds the 3D models app (explore/) and puts it in static/explore, so that it is served by this app at /explore.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const run = (c) => execSync(c, { cwd: 'explore', stdio: 'inherit' });
if (!fs.existsSync('explore/node_modules/three') || process.env.CI || process.env.VERCEL) run('npm ci --no-audit --no-fund');
run('npm run build');
fs.rmSync('static/explore', { recursive: true, force: true });
fs.cpSync('explore/dist', 'static/explore', { recursive: true });
if (!fs.existsSync('static/explore/index.html')) throw new Error('explore did not build');
