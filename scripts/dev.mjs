import { spawn } from 'node:child_process';
import './copy-pyodide.mjs';
const run = (...a) => spawn(process.execPath, a, { stdio: 'inherit' });
const ps = [run('--watch', 'server/index.ts'), run('node_modules/vite/bin/vite.js')];
const stop = () => { ps.forEach((p) => p.kill()); process.exit(); };
process.on('SIGINT', stop); process.on('SIGTERM', stop); ps.forEach((p) => p.on('exit', stop));
