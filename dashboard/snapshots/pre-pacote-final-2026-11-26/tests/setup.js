import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const PROJ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(os.homedir(), '.claude/skills/dashboard-engine/engine/build/build.py');

export default function () {
  // Falha do build (validador/oráculo/SHA) derruba a suíte.
  const env = { ...process.env, PYTHONIOENCODING: 'utf-8' };
  execFileSync('python', [BUILD, '--projeto', PROJ], { stdio: 'inherit', env });
  // Leiaute da Nassau: config gerada da principal, depois o build próprio.
  execFileSync('python', [path.join(PROJ, 'estilo-nassau/gerar_config.py')], { stdio: 'inherit', env });
  execFileSync('python', [BUILD, '--projeto', path.join(PROJ, 'estilo-nassau')], { stdio: 'inherit', env });
  execFileSync('python', [path.join(PROJ, 'tema-moderno.py'), '--origem', path.join(PROJ, 'dist/holambra-estilo-nassau.html'),
    '--destino', path.join(PROJ, 'dist/holambra-estilo-nassau-moderno.html')], { stdio: 'inherit', env });
}
