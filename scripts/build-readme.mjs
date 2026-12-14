#!/usr/bin/env node
// Builds README.md and README.zh-CN.md from collections/*.json.
// Run: node scripts/build-readme.mjs        (writes both files)
//      node scripts/build-readme.mjs --check (fails if they are out of date)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://skillrove.dev';
const HUB = `${SITE}/ai-videos`;
const CATEGORIES = [
  ['launch', 'Launch films', '发布片'],
  ['game', 'Games', '游戏'],
  ['3d', '3D scenes', '3D 场景'],
  ['motion', 'Motion graphics', '动态图形'],
  ['explainer', 'Explainers', '讲解视频'],
  ['comparison', 'Model comparisons', '模型对比'],
];
const CATEGORY_IDS = new Set(CATEGORIES.map(([id]) => id));
const SLUG = /^[a-z0-9_-]+-\d{6}$/;
const URL_X = /^https:\/\/x\.com\/[A-Za-z0-9_]+\/status\/\d+$/;

const collections = readdirSync(join(root, 'collections'))
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => validate(f, JSON.parse(readFileSync(join(root, 'collections', f), 'utf8'))))
  .sort((a, b) => b.released.localeCompare(a.released));

function validate(file, c) {
  const fail = (msg) => { throw new Error(`${file}: ${msg}`); };
  for (const k of ['slug', 'model', 'maker', 'released', 'collectedAt', 'skillrove']) if (!c[k]) fail(`missing ${k}`);
  if (!Array.isArray(c.videos) || !c.videos.length) fail('no videos');
  const seen = new Set();
  for (const v of c.videos) {
    const where = `video ${v.slug || v.url}`;
    if (!SLUG.test(v.slug || '')) fail(`${where}: bad slug`);
    if (!URL_X.test(v.url || '')) fail(`${where}: url must be an x.com status link`);
    if (seen.has(v.url)) fail(`${where}: duplicate`);
    seen.add(v.url);
    if (!CATEGORY_IDS.has(v.category)) fail(`${where}: unknown category ${v.category}`);
    if (!v.title?.en || !v.title?.zh) fail(`${where}: needs title.en and title.zh`);
    if (!(v.seconds > 0)) fail(`${where}: needs seconds`);
  }
  return c;
}

const length = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const COLUMNS = 3;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// X serves a ~680px rendition with name=small, light enough for a grid.
const thumb = (url) => `${url}${url.includes('?') ? '&' : '?'}name=small`;
const anchor = (s) => s.toLowerCase().replace(/[^a-z0-9一-鿿 -]/g, '').trim().replace(/ /g, '-');

function render(lang) {
  const zh = lang === 'zh';
  const t = (en, zhText) => (zh ? zhText : en);
  const total = collections.reduce((n, c) => n + c.videos.length, 0);
  const out = [];
  out.push(`# Awesome GPT-6.3 Astra Videos`, '');
  out.push(zh
    ? `[English](README.md) · **简体中文**`
    : `**English** · [简体中文](README.zh-CN.md)`, '');
  out.push(t(
    `A curated, open list of videos people made with OpenAI's GPT-6.3 Astra: games, 3D scenes, launch films, explainers and model comparisons, each linked to the creator's original post on X. ${total} videos so far.`,
    `一份开放的精选清单，收录人们用 OpenAI GPT-6.3 Astra 做出的视频：游戏、3D 场景、发布片、讲解视频和模型对比，每条都链接到创作者在 X 上的原帖。目前共 ${total} 个视频。`), '');
  out.push(t(
    `**Watch them with category filters and an inline player at [skillrove.dev/ai-videos/gpt-astra-6-3](${HUB}/gpt-astra-6-3).**`,
    `**带分类筛选和内嵌播放器的浏览页面：[skillrove.dev/zh/ai-videos/gpt-astra-6-3](${SITE}/zh/ai-videos/gpt-astra-6-3)。**`), '');
  out.push(`## ${t('Collections', '合集')}`, '');
  for (const c of collections) {
    out.push(`- [${c.model}](#${anchor(c.model)}) (${c.maker}, ${c.released}): ${c.videos.length} ${t('videos', '个视频')}`);
  }
  out.push('');

  for (const c of collections) {
    const page = zh ? c.skillrove.replace(SITE, `${SITE}/zh`) : c.skillrove;
    out.push(`## ${c.model}`, '');
    if (c.intro) out.push(c.intro[lang], '');
    out.push(`${t('Browse on Skillrove', '在 Skillrove 浏览')}: ${page}`, '');
    if (c.about?.length) {
      out.push(`<details><summary>${t(`About ${c.model}`, `关于 ${c.model}`)}</summary>`, '');
      for (const a of c.about) out.push(`- ${a[lang]}`);
      if (c.sources?.length) out.push('', `${t('Sources', '来源')}: ${c.sources.map((s) => `[${s.label}](${s.url})`).join(' · ')}`);
      out.push('', '</details>', '');
    }
    for (const [id, en, zhLabel] of CATEGORIES) {
      const videos = c.videos.filter((v) => v.category === id).sort((a, b) => b.likes - a.likes);
      if (!videos.length) continue;
      out.push(`### ${t(en, zhLabel)} (${videos.length})`, '');
      out.push('<table>');
      for (let i = 0; i < videos.length; i += COLUMNS) {
        out.push('<tr>');
        for (const v of videos.slice(i, i + COLUMNS)) {
          const title = esc(v.title[lang]) + (v.prompt ? t(' · <i>prompt shared</i>', ' · <i>附提示词</i>') : '');
          out.push(`<td width="33%" valign="top">`);
          out.push(`<a href="${v.url}"><img src="${thumb(v.poster)}" alt="${esc(v.title[lang])}" width="100%"></a><br>`);
          out.push(`<sub>▶ ${length(v.seconds)}</sub> <b>${title}</b><br>`);
          out.push(`<sub><a href="https://x.com/${v.handle}">@${esc(v.handle)}</a> · <a href="${v.url}">${t('Watch on X', '在 X 观看')}</a> · <a href="${page}/${v.slug}">Skillrove</a></sub>`);
          out.push('</td>');
        }
        out.push('</tr>');
      }
      out.push('</table>');
      out.push('');
    }
    out.push(t(
      `Likes were read on ${c.collectedAt}. Titles are ours; every video belongs to its creator.`,
      `点赞数读取于 ${c.collectedAt}。标题由我们撰写，视频版权归各自创作者所有。`), '');
  }

  out.push(`## ${t('Contributing', '参与贡献')}`, '');
  out.push(t(
    `Found a video that belongs here, or made one? Open an issue or a pull request that adds it to the collection's JSON file in [\`collections/\`](collections). See [CONTRIBUTING.md](CONTRIBUTING.md).`,
    `发现了值得收录的视频，或者自己做了一个？提交 issue，或者提交 PR 把它加进 [\`collections/\`](collections) 里对应的 JSON 文件。详见 [CONTRIBUTING.md](CONTRIBUTING.md)。`), '');
  out.push(t(
    `If you made one of these videos and want it removed or credited differently, open an issue and we will change it.`,
    `如果你是其中某个视频的作者，希望移除或修改署名，请提交 issue，我们会及时处理。`), '');
  out.push(`## ${t('License', '许可')}`, '');
  out.push(t(
    `The list and its data are [CC BY 4.0](LICENSE). The videos are not part of this repository: they stay on X and belong to their creators.`,
    `清单和数据采用 [CC BY 4.0](LICENSE) 许可。视频本身不在本仓库中，仍托管在 X 上，版权归创作者所有。`), '');
  out.push(t(
    `Maintained by [Skillrove](${SITE}), a library of agent skills for Claude Code and Codex.`,
    `由 [Skillrove](${SITE}/zh) 维护，这是一个面向 Claude Code 和 Codex 的智能体技能库。`), '');
  return out.join('\n');
}

const files = { 'README.md': render('en'), 'README.zh-CN.md': render('zh') };
if (process.argv.includes('--check')) {
  const stale = Object.entries(files).filter(([f, text]) => {
    try { return readFileSync(join(root, f), 'utf8') !== text; } catch { return true; }
  });
  if (stale.length) {
    console.error(`Out of date: ${stale.map(([f]) => f).join(', ')}. Run: node scripts/build-readme.mjs`);
    process.exit(1);
  }
  console.log('README files are up to date.');
} else {
  for (const [f, text] of Object.entries(files)) writeFileSync(join(root, f), text);
  console.log(`Wrote README.md and README.zh-CN.md (${collections.length} collection(s)).`);
}
