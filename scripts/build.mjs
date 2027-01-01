import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeStaticSupportPages, addStaticSupportSitemap } from './smartphone-static.mjs';
import { makeMangaWorkPages } from './manga-static.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const sourceFiles = [
  'index.html', 'styles.css', 'product-pages.css', 'script.js', 'favicon.svg', 'robots.txt', 'sitemap.xml',
  'games/tama-storm/index.html', 'games/tama-storm/game.css', 'games/tama-storm/config.mjs', 'games/tama-storm/stages.mjs', 'games/tama-storm/engine.mjs', 'games/tama-storm/play.mjs',
  'resources/index.html', 'resources/resources.css',
  'resources/mobile-battery-comparison/index.html', 'resources/mobile-battery-comparison/comparison.css', 'resources/mobile-battery-comparison/comparison_2026-12-29.csv',
  'resources/smartphone-support/index.html', 'resources/smartphone-support/support.css', 'resources/smartphone-support/support.js', 'resources/smartphone-support/smartphone_support_jp_2026-12-28.csv',
  'resources/manga-guide/index.html', 'resources/manga-guide/guide.css', 'resources/manga-guide/guide.js',
  'resources/privacy-checklist/index.html', 'resources/privacy-checklist/privacy-checklist.pdf', 'resources/privacy-checklist/preview.png',
  'products/dokoiku/index.html',
  'products/othello-scout/index.html',
  'products/domain-shield/index.html',
  'products/packet-lab/index.html',
  'products/sleek-manual-maker/index.html',
  'products/smart-feedback-hub/index.html',
  'products/phone-transfer/index.html',
  'assets/hero.png', 'assets/hero.webp', 'assets/og.png', 'assets/spotlock-camera.png', 'assets/kaulist.png', 'assets/chanriva.png', 'assets/pc-renamer.png',
  'fonts/IBMPlexSansJP-Regular.woff2', 'fonts/IBMPlexSansJP-Medium.woff2',
  'fonts/IBMPlexSansJP-SemiBold.woff2', 'fonts/OFL.txt', 'provenance/index.html'
];
const env = process.env;

await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(path.join(out, 'provenance'), { recursive: true });

const manifestEntries = [];
for (const relative of sourceFiles) {
  const source = path.join(root, relative);
  const target = path.join(out, relative);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.copyFile(source, target);
  
}
const csv = await fs.readFile(path.join(root,'resources/smartphone-support/smartphone_support_jp_2026-12-28.csv'),'utf8');
const mangaIndex = await fs.readFile(path.join(root,'resources/manga-guide/index.html'),'utf8');
const staticPages = new Map([...makeStaticSupportPages(csv), ...makeMangaWorkPages(mangaIndex)]);
for (const [relative, contents] of staticPages) {
  const target = path.join(out, relative);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, contents, 'utf8');
}
const sitemapTarget = path.join(out,'sitemap.xml');
await fs.writeFile(sitemapTarget, addStaticSupportSitemap(await fs.readFile(sitemapTarget,'utf8'), staticPages), 'utf8');
for (const relative of [...sourceFiles,...staticPages.keys()]) {
  const digest = createHash('sha256').update(await fs.readFile(path.join(out,relative))).digest('hex');
  manifestEntries.push({ digest, filePath: relative.replaceAll('\\', '/') });
}
manifestEntries.sort((a, b) => a.filePath.localeCompare(b.filePath));
const manifest = `${manifestEntries.map(({ digest, filePath }) => `${digest}  ${filePath}`).join('\n')}\n`;
const manifestHash = createHash('sha256').update(manifest).digest('hex');
await fs.writeFile(path.join(out, 'provenance', 'manifest.sha256'), manifest);

const provenance = {
  product: 'Shinp Studio website',
  publisher: 'Shinp Studio',
  repository: env.GITHUB_REPOSITORY ? `${env.GITHUB_SERVER_URL || 'https://github.com'}/${env.GITHUB_REPOSITORY}` : '未設定',
  commitSha: env.GITHUB_SHA || '未設定',
  workflow: env.GITHUB_WORKFLOW || (env.GITHUB_ACTIONS ? 'GitHub Actions' : '未設定'),
  run: env.GITHUB_SERVER_URL && env.GITHUB_REPOSITORY && env.GITHUB_RUN_ID ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}` : '未設定',
  releaseStartedAt: env.RELEASE_STARTED_AT || null,
  publishedAt: null,
  manifestPath: '/provenance/manifest.sha256',
  manifestSha256: manifestHash,
  attestation: env.ATTESTATION_URL || null
};
await fs.writeFile(path.join(out, 'provenance', 'provenance.json'), `${JSON.stringify(provenance, null, 2)}\n`);

console.log(`Built ${manifestEntries.length} files into ${path.relative(root, out)}`);
console.log(`Manifest SHA-256: ${manifestHash}`);
