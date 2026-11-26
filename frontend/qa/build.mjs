// QA harness (NOT part of the product build). Bundles the real frontend source with esbuild and compiles Tailwind v4,
// stubbing only the third-party packages that are not installed offline (lucide-react, recharts, qrcode.react, 3 radix primitives).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const NM = '/opt/npm-tools/node_modules';
const require = createRequire(NM + '/');
const esbuild = require('esbuild');
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const src = join(root, 'src');
const out = join(here, 'dist');
mkdirSync(out, { recursive: true });

const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(src).filter((f) => /\.(tsx?|css)$/.test(f));

// lucide stub: one tiny svg component per icon name that the source imports
const icons = new Set();
for (const f of files.filter((f) => /\.tsx?$/.test(f))) {
  for (const m of readFileSync(f, 'utf8').matchAll(/import\s*\{([^}]+)\}\s*from\s*'lucide-react'/g))
    m[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean).forEach((n) => icons.add(n));
}
// Real Lucide glyphs via react-icons/lu (same designs); any name without a match falls back to a plain circle
const lu = require('react-icons/lu');
const ALIAS = { CheckCircle2: 'LuCircleCheck', CheckCircle: 'LuCircleCheckBig', AlertCircle: 'LuCircleAlert', BarChart3: 'LuChartColumn', Globe2: 'LuGlobe', HelpCircle: 'LuCircleQuestionMark' };
const luName = (n) => ALIAS[n] && lu[ALIAS[n]] ? ALIAS[n] : ['Lu' + n, 'Lu' + n.replace(/^Home$/, 'House'), 'Lu' + n.replace(/Alert/, 'Triangle'), 'Lu' + n.replace(/^(.*)Icon$/, '$1')].find((k) => lu[k]);
const found = [...icons].filter(luName), missing = [...icons].filter((n) => !luName(n));
writeFileSync(join(here, 'stubs', 'lucide.tsx'),
  `import * as React from 'react';\nimport * as lu from 'react-icons/lu';\nconst circle = (name: string) => ({ size = 24, className, ...p }: any) => <svg data-icon={name} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} {...p}><circle cx="12" cy="12" r="9" /></svg>;\n` +
  found.map((n) => `export const ${n} = lu.${luName(n)} as any;`).join('\n') + '\n' + missing.map((n) => `export const ${n} = circle('${n}');`).join('\n') + '\n');
console.log('icons: real', found.length, 'fallback', missing);

await esbuild.build({
  entryPoints: [join(src, 'main.tsx')], bundle: true, outfile: join(out, 'app.js'), format: 'esm', platform: 'browser', jsx: 'automatic', sourcemap: true,
  nodePaths: [NM], logLevel: 'warning', loader: { '.css': 'empty' },
  define: { 'process.env.NODE_ENV': '"development"' },
  alias: {
    '@': src, 'lucide-react': join(here, 'stubs/lucide.tsx'), recharts: join(here, 'stubs/recharts.tsx'), 'qrcode.react': join(here, 'stubs/qrcode.tsx'),
    '@radix-ui/react-slot': join(here, 'stubs/radix-slot.tsx'), '@radix-ui/react-progress': join(here, 'stubs/radix-progress.tsx'), '@radix-ui/react-tabs': join(here, 'stubs/radix-tabs.tsx'),
  },
});

// Tailwind v4 via its compiler API; candidates = every token found in the sources (superset is fine)
const { compile } = await import(pathToFileURL(NM + '/tailwindcss/dist/lib.mjs').href);
const strip = (f) => readFileSync(join(src, 'styles', f), 'utf8').replace(/@import[^\n]*\n/g, '');
const base = readFileSync(join(src, 'styles/tailwind.css'), 'utf8').replace(/@import 'tw-animate-css';/, '').replace(/@source [^\n]+\n/, '').replace(" source(none)", '') + '\n' + strip('theme.css') + '\n' + strip('index.css');
const compiler = await compile(base, {
  base: NM + '/tailwindcss', loadStylesheet: async (id, b) => {
    const p = id === 'tailwindcss' ? NM + '/tailwindcss/index.css' : id.startsWith('tailwindcss/') ? NM + '/tailwindcss/' + id.slice(12) : resolve(b, id);
    return { path: p, base: dirname(p), content: readFileSync(p, 'utf8') };
  },
});
const tokens = new Set();
for (const f of files.filter((f) => /\.(tsx?)$/.test(f))) for (const m of readFileSync(f, 'utf8').matchAll(/[^\s"'`{}<\\]+/g)) tokens.add(m[0]);
let css = compiler.build([...tokens]);
writeFileSync(join(out, 'app.css'), css);
writeFileSync(join(out, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"/><title>GDM</title><link rel="stylesheet" href="/app.css"/></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>`);
console.log('built', { icons: icons.size, cssKB: Math.round(css.length / 1024) });
