import path from 'node:path';
import {captureLocalSnapshot, verifyLocalSnapshot, restoreLocalSnapshot} from './local-recovery-core.mjs';

const [operation, ...args] = process.argv.slice(2), values = {};
try {
for (let i = 0; i < args.length; i += 2) {
  if (!/^--[a-z][a-z0-9-]*$/.test(args[i]) || !args[i + 1] || args[i + 1].startsWith('--') || Object.hasOwn(values, args[i])) throw Object.assign(Error('Use explicit unique --name value arguments.'), {code: 'RECOVERY_ARGUMENTS'});
  values[args[i]] = args[i + 1];
}
const allowed = operation === 'capture' ? ['--fixture', '--runtime'] : operation === 'verify' ? ['--snapshot', '--manifest-sha256'] : operation === 'restore' ? ['--snapshot', '--manifest-sha256', '--destination'] : [];
if (!allowed.length || Object.keys(values).some(key => !allowed.includes(key)) || allowed.some(key => !values[key])) throw Object.assign(Error('capture --fixture <manifest> --runtime <runtime-proof> | verify --snapshot <folder> --manifest-sha256 <trusted-hash> | restore --snapshot <folder> --manifest-sha256 <trusted-hash> --destination <new-.sites-runtime/regression-recovered-id>'), {code: 'RECOVERY_ARGUMENTS'});
  let result;
  if (operation === 'capture') result = await captureLocalSnapshot({fixtureManifest: path.resolve(values['--fixture']), runtimeManifest: path.resolve(values['--runtime'])});
  if (operation === 'verify') {
    const verified = await verifyLocalSnapshot({snapshot: values['--snapshot'], manifestSha256: values['--manifest-sha256']});
    result = {snapshot: verified.snapshot, manifestSha256: verified.manifestSha256, files: verified.manifest.files.length, bytes: verified.manifest.bytes, valid: true};
  }
  if (operation === 'restore') result = await restoreLocalSnapshot({snapshot: values['--snapshot'], manifestSha256: values['--manifest-sha256'], destination: values['--destination']});
  console.log(JSON.stringify({operation, scope: 'Owned stopped synthetic local D1/R2 only; no production/provider access', ...result}));
} catch (error) {
  console.error(JSON.stringify({operation, code: error.code ?? 'RECOVERY_FAILED', message: error.message, incompleteDirectory: error.incompleteDirectory ?? null}));
  process.exitCode = 1;
}
