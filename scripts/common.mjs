import {bundle} from '@remotion/bundler';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
export const root = path.resolve(import.meta.dirname, '..');
const cands = [process.env.REMOTION_BROWSER, ...(fs.existsSync('/opt/pw-browsers') ? fs.readdirSync('/opt/pw-browsers').filter((d) => /^chromium_headless_shell-/.test(d)).flatMap((d) => ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-headless-shell-linux64/headless_shell'].map((x) => `/opt/pw-browsers/${d}/${x}`)) : [])];
/** null = let Remotion fetch its own */
export const browserExecutable = cands.find((p) => p && fs.existsSync(p)) ?? null;
export const chromiumOptions = {gl: 'swangle', enableMultiProcessOnLinux: true};
/** bundles are cached by a hash of src/ + public/, so re-running stills on unchanged code is instant */
export const makeBundle = async () => {
  const h = createHash('sha1');
  const walk = (d) => { for (const e of fs.readdirSync(d, {withFileTypes: true}).sort((a, b) => (a.name < b.name ? -1 : 1))) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { h.update(p); h.update(fs.readFileSync(p)); } } };
  walk(path.join(root, 'src')); walk(path.join(root, 'public'));
  const dir = path.join(root, '.cache', `bundle-${h.digest('hex').slice(0, 12)}`);
  if (!fs.existsSync(path.join(dir, 'done'))) {
    if (fs.existsSync(path.join(root, '.cache'))) for (const d of fs.readdirSync(path.join(root, '.cache'))) if (d.startsWith('bundle-') && Date.now() - fs.statSync(path.join(root, '.cache', d)).mtimeMs > 36e5) fs.rmSync(path.join(root, '.cache', d), {recursive: true});
    await bundle({entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public'), outDir: dir}); fs.writeFileSync(path.join(dir, 'done'), '');
  }
  return dir;
};
