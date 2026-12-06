import { createInterface } from 'node:readline/promises';
import { emitKeypressEvents, type Key } from 'node:readline';
import { AdminSetupError, createInitialAdmin, initializeCredentialFile } from '../src/auth/adminSetup';
import { resolveDataRoot } from '../src/paths';

function readHiddenPassword(prompt: string): Promise<string> {
  process.stdout.write(prompt);
  emitKeypressEvents(process.stdin);
  const wasRaw = process.stdin.isRaw;
  process.stdin.setRawMode(true);
  process.stdin.resume();
  return new Promise((resolve, reject) => {
    let secret = '';
    const cleanup = () => {
      process.stdin.removeListener('keypress', onKey);
      process.stdin.setRawMode(wasRaw ?? false);
      process.stdin.pause();
      process.stdout.write('\n');
    };
    const onKey = (text: string | undefined, key: Key = {}) => {
      if (key.ctrl && key.name === 'c') {
        cleanup(); reject(new AdminSetupError('Setup cancelled. No account was created.')); return;
      }
      if (key.name === 'return' || key.name === 'enter') { cleanup(); resolve(secret); return; }
      if (key.name === 'backspace') { secret = Array.from(secret).slice(0, -1).join(''); return; }
      if (key.ctrl || key.meta || key.name === 'escape' || key.name === 'tab') return;
      if (text && Array.from(text).every((character) => {
        const code = character.codePointAt(0) ?? 0;
        return code >= 32 && code !== 127;
      })) secret += text;
    };
    process.stdin.on('keypress', onKey);
  });
}

async function main() {
  const args = process.argv.slice(2);
  const dataRoot = resolveDataRoot();
  if (args.length === 1 && args[0] === '--init') {
    const created = await initializeCredentialFile(dataRoot);
    console.log(created ? 'Created private login.json with no accounts. Run npm run admin:setup to choose credentials.' : 'login.json already exists; its contents were preserved.');
    console.log('Private data directory: ' + dataRoot);
    return;
  }
  if (args.length || !process.stdin.isTTY || !process.stdout.isTTY) {
    throw new AdminSetupError('Run npm run admin:setup in an interactive terminal. Do not pass passwords as command arguments.');
  }
  console.log('Create the first admin account. Password entry is hidden and only its scrypt hash is stored.');
  const input = createInterface({ input: process.stdin, output: process.stdout });
  let id: string;
  try { id = await input.question('Admin user ID: '); } finally { input.close(); }
  const password = await readHiddenPassword('Password (12–128 characters): ');
  const confirmation = await readHiddenPassword('Confirm password: ');
  if (password.normalize('NFC') !== confirmation.normalize('NFC')) throw new AdminSetupError('Passwords do not match. No account was created.');
  await createInitialAdmin(dataRoot, id, password);
  console.log('Admin account created. Sign in using this user ID and password through the JSON-backed admin server.');
  console.log('Private data directory: ' + dataRoot);
}

main().catch((error: unknown) => {
  console.error(error instanceof AdminSetupError ? error.message : 'Admin setup failed. Check that the private data directory is readable and writable.');
  process.exitCode = 1;
});
