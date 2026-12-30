// Writes the site's text into its HTML after the build, for search engines and AI tools that don't run the app.
// The guides sit behind tabs, so they also get one page of their own at /guide/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const site = 'https://vibe-coding.venugopinath.me'
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const render = async (file) => renderToStaticMarkup(React.createElement((await vite.ssrLoadModule(file)).default))
const replace = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`index.html changed: could not find ${from}`)
  return text.replaceAll(from, () => to)
}

const root = '<div id="root"></div>'
const page = readFileSync('dist/index.html', 'utf8')
writeFileSync('dist/index.html', replace(page, root,
  `<div id="root">${await render('/App.tsx')}</div>\n  <noscript><a href="/guide/">Read the whole guide on one page</a></noscript>`))

const sections = [
  ["I'm new to vibe coding", '/components/Curriculum.tsx'],
  ['How software works', '/components/ToolsSection.tsx'],
  ['Build and deploy your first app', '/components/WebsiteBuilderGuide.tsx']
]
let body = ''
for (const [heading, file] of sections) {
  body += `<section><h2 class="text-3xl font-bold font-serif max-w-7xl mx-auto px-4 pt-16">${heading}</h2>${await render(file)}</section>`
}
await vite.close()

const title = 'Vibe Coding: the whole guide on one page'
let guide = page.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
guide = replace(guide, `<link rel="canonical" href="${site}/" />`, `<link rel="canonical" href="${site}/guide/" />`)
guide = replace(guide, `<meta property="og:url" content="${site}/" />`, `<meta property="og:url" content="${site}/guide/" />`)
// This page has no script, so nothing would fade or focus these on scroll.
guide = replace(guide, '</head>', '<style>[style*="opacity:0"]{opacity:1!important;transform:none!important}</style>\n</head>')
guide = replace(guide, root, `<main class="min-h-screen bg-black text-white font-sans pb-24">
  <header class="max-w-7xl mx-auto px-4 pt-16">
    <h1 class="text-5xl font-bold font-serif">${title}</h1>
    <p class="mt-6"><a class="text-brand-primary underline" href="/">Open the interactive version</a> to use the buttons and step through the examples.</p>
  </header>${body}</main>`)
guide = replace(guide, 'opacity-30 scale-[0.98] blur-[2px]', '')
mkdirSync('dist/guide', { recursive: true })
writeFileSync('dist/guide/index.html', guide)
