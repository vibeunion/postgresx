import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const distDir = process.argv[2];
if (!distDir) {
  console.error("usage: node scripts/rewrite-dts-extensions.mjs <dist-dir>");
  process.exit(1);
}

// tsc keeps the extensionless relative specifiers from the source. NodeNext
// consumers only resolve those declaration imports when they end in .js.
const relativeSpecifier = /(from\s+["'])(\.\.?\/[^"']+)(["'])/g;

function withJsExtension(specifier) {
  if (/\.(?:js|mjs|cjs|json)$/.test(specifier)) return specifier;
  return `${specifier}.js`;
}

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    if (!entry.name.endsWith(".d.ts")) continue;
    const source = await readFile(path, "utf8");
    const rewritten = source.replace(relativeSpecifier, (_match, prefix, specifier, suffix) => {
      return `${prefix}${withJsExtension(specifier)}${suffix}`;
    });
    if (rewritten !== source) await writeFile(path, rewritten);
  }
}

await walk(distDir);
