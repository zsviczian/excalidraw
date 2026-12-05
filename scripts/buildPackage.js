const path = require("path");
const fs = require("fs");
const { pathToFileURL } = require("url");

const { build } = require("esbuild");
const { sassPlugin } = require("esbuild-sass-plugin");

const { parseEnvVariables } = require("../packages/excalidraw/env.cjs");

const ENV_VARS = {
  development: {
    ...parseEnvVariables(`${__dirname}/../.env.development`),
    DEV: true,
  },
  production: {
    ...parseEnvVariables(`${__dirname}/../.env.production`),
    PROD: true,
  },
};

// Resolve a relative path from the source file's directory
const resolveRelativePath = (importPath, sourceFile) => {
  const sourceDir = path.dirname(sourceFile);
  const extensions = [".scss", ".css", ""];

  for (const ext of extensions) {
    const fullPath = path.resolve(sourceDir, importPath + ext);
    if (fs.existsSync(fullPath)) {
      return fullPath;
    }
    // Try with underscore prefix for partials
    const partialPath = path.join(
      path.dirname(fullPath),
      `_${path.basename(fullPath)}`,
    );
    if (fs.existsSync(partialPath)) {
      return partialPath;
    }
  }
  return null;
};

// Precompile function to convert relative paths to absolute paths
const precompile = (source, sourcePath) => {
  // Match @use and @forward statements with relative paths
  const importRegex = /(@use|@forward)\s+["'](\.[^"']+)["']/g;

  return source.replace(importRegex, (match, directive, importPath) => {
    const resolvedPath = resolveRelativePath(importPath, sourcePath);
    if (resolvedPath) {
      // Convert to file:// URL format for sass
      const fileUrl = pathToFileURL(resolvedPath).href;
      return `${directive} "${fileUrl}"`;
    }
    return match;
  });
};

// zsviczian START -- the published fork embeds workspace source packages.
// Publishing this package does not publish matching @excalidraw workspace
// packages, especially history, so a clean npm consumer cannot resolve them.
const workspaceAliases = Object.fromEntries(
  [
    "common",
    "element",
    "fractional-indexing",
    "history",
    "laser-pointer",
    "math",
    "sloppy",
    "utils",
  ].map((name) => [
    `@excalidraw/${name}`,
    path.resolve(__dirname, `../packages/${name}/src`),
  ]),
);
// zsviczian END

// excludes all external dependencies and bundles only the source code
const getConfig = (outdir) => ({
  outdir,
  bundle: true,
  splitting: true,
  format: "esm",
  packages: "external",
  plugins: [
    sassPlugin({
      precompile,
    }),
  ],
  target: "es2020",
  assetNames: "[dir]/[name]",
  chunkNames: "[dir]/[name]-[hash]",
  // zsviczian START -- bundle the local source graph; published dependencies remain external.
  alias: workspaceAliases,
  // external: [
  //   "@excalidraw/common",
  //   "@excalidraw/element",
  //   "@excalidraw/history",
  //   "@excalidraw/math",
  //   "@excalidraw/sloppy",
  //   "@excalidraw/fractional-indexing",
  // ],
  // zsviczian END
  loader: {
    ".woff2": "file",
  },
});

function buildDev(config) {
  return build({
    ...config,
    sourcemap: true,
    define: {
      __EXCALIDRAW_HOST_MERMAID_ONLY__: "true", // zsviczian -- retain the fork npm package's Extras boundary.
      "import.meta.env": JSON.stringify(ENV_VARS.development),
    },
  });
}

function buildProd(config) {
  return build({
    ...config,
    minify: true,
    define: {
      __EXCALIDRAW_HOST_MERMAID_ONLY__: "true", // zsviczian -- retain the fork npm package's Extras boundary.
      "import.meta.env": JSON.stringify(ENV_VARS.production),
    },
  });
}

const createESMRawBuild = async () => {
  const chunksConfig = {
    entryPoints: [
      "index.tsx",
      "**/*.chunk.ts",
      // its own entry (`@excalidraw/excalidraw/fonts/google`), so that the
      // catalog stays out of the main bundle and loads without the editor
      // (entries are emitted flat, by name)
      { in: "fonts/google/index.ts", out: "fonts-google" },
      // The catalog, which the entry above imports on first use. An entry
      // too, so that it's emitted next to it: as a chunk it would land in
      // `fonts/google/`, and `fonts/` is the folder of font files which
      // hosts copy over to serve them themselves
      { in: "fonts/google/catalog.json", out: "fonts-google-catalog" },
    ],
    entryNames: "[name]",
  };

  // development unminified build with source maps
  await buildDev({
    ...getConfig("dist/dev"),
    ...chunksConfig,
  });

  // production minified buld without sourcemaps
  await buildProd({
    ...getConfig("dist/prod"),
    ...chunksConfig,
  });
};

(async () => {
  await createESMRawBuild();
})();
