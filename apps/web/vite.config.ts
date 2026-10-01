import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";
import fs from "node:fs";
import path from "node:path";

/**
 * Plugin to automatically transform barrel imports `import { Heart } from 'lucide-svelte'`
 * into direct granular imports `import Heart from 'lucide-svelte/icons/heart'`.
 * This avoids Vite reading and pre-bundling ~1,700 icon files in dev mode,
 * slashing cold start and initial page load from ~28s down to <200ms.
 */
function lucideDirectImports(): Plugin {
  let iconMap: Map<string, string> | null = null;

  function getIconMap() {
    if (iconMap) return iconMap;
    iconMap = new Map();
    try {
      const indexFile = path.resolve(
        "node_modules/lucide-svelte/dist/icons/index.js",
      );
      if (fs.existsSync(indexFile)) {
        const content = fs.readFileSync(indexFile, "utf8");
        const regex =
          /export \{ default as ([a-zA-Z0-9]+) \} from '\.\/([a-z0-9\-]+)\.svelte';/g;
        let m;
        while ((m = regex.exec(content)) !== null) {
          iconMap.set(m[1], m[2]);
        }
      }
    } catch (e) {
      console.error("[lucideDirectImports] Failed to load icon map:", e);
    }
    return iconMap;
  }

  return {
    name: "vite-plugin-lucide-direct-imports",
    enforce: "pre",
    transform(code, id) {
      if (!id.endsWith(".svelte") && !id.endsWith(".ts") && !id.endsWith(".js"))
        return;
      if (!code.includes("lucide-svelte")) return;

      const map = getIconMap();
      if (map.size === 0) return;

      const newCode = code.replace(
        /import\s*\{([\s\S]*?)\}\s*from\s*['"]lucide-svelte['"];?/g,
        (_, importsStr) => {
          const rawImports = importsStr
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean);
          const lines: string[] = [];
          for (const raw of rawImports) {
            const parts = raw.split(/\s+as\s+/);
            const name = parts[0].trim();
            const alias = parts[1] ? parts[1].trim() : name;
            const file = map.get(name);
            if (file) {
              lines.push(`import ${alias} from 'lucide-svelte/icons/${file}';`);
            } else {
              lines.push(`import { ${raw} } from 'lucide-svelte';`);
            }
          }
          return lines.join("\n");
        },
      );

      return {
        code: newCode,
        map: null,
      };
    },
  };
}

export default defineConfig({
  plugins: [lucideDirectImports(), tailwindcss(), sveltekit()],
  server: {
    fs: {
      allow: ["../.."],
    },
  },
});
