import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PROJ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Gera só a dashboard em uso (aprovações + clique + moderno); falha do build derruba a suíte.
export default function () {
  execFileSync('python', [path.join(PROJ, 'gerar_unico.py')], { stdio: 'inherit', cwd: PROJ, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
}
