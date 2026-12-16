# Vendored libraries

Local copies, so a deck works offline and straight from disk.

| File        | Library                                                   | Version | Global   |
| ----------- | --------------------------------------------------------- | ------- | -------- |
| `marked.js` | [marked](https://marked.js.org), UMD build                | 18.4.2  | `marked` |
| `shiki.js`  | [Shiki](https://shiki.style), html grammar, monokai theme | 4.6.1   | `Shiki`  |

Licences are in `LICENSES.txt`.

## Updating

Run this in an empty folder outside the repo, then copy both files here and
update the versions above.

```sh
npm init -y
npm install shiki marked esbuild

cat > entry.js <<'EOF'
export { createHighlighterCoreSync } from 'shiki/core';
export { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
export { default as html } from 'shiki/langs/html.mjs';
export { default as theme } from 'shiki/themes/monokai.mjs';
EOF

npx esbuild entry.js --bundle --minify --format=iife --global-name=Shiki --charset=utf8 --outfile=shiki.js
cp node_modules/marked/lib/marked.umd.js marked.js
```

For another [theme](https://shiki.style/themes), replace `monokai` in `entry.js`,
then match the `--code-*` colours in `assets/styles/theme.css` to it.

To highlight another language, export its grammar from `entry.js` and add it to
`langs` in `jpress.js`.
