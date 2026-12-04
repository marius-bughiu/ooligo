/**
 * Works around a build-time memory leak in @tailwindcss/vite (seen in 4.2.4,
 * still present in 4.3.5).
 *
 * The plugin's build transform calls
 *   root.generate(css, (file) => this.addWatchFile(file), ...)
 * and the compiler it caches per CSS file keeps that arrow as `onDependency`.
 * The arrow closes over Rollup's transform context (`this`), which reaches
 * the whole module graph: every bundled module's AST, including all ~8,800
 * compiled MDX entries. The cache lives as long as the plugin, so after the
 * SSR bundle is done the graph stays in memory for the whole static
 * generation phase. That is ~0.8 MB per content entry, and it is what pushed
 * the production build past the 8 GB heap on 2026-11-21.
 *
 * This wrapper hands the transform a stand-in `this` that forwards to the
 * real Rollup context only until the build ends, then drops it, so the graph
 * can be garbage-collected before pages are rendered. Tailwind only touches
 * the context during the transform itself (addWatchFile, environment), so
 * forwarding stops being needed once the build is over.
 */
const BUILD_TRANSFORM = "@tailwindcss/vite:generate:build";

export function releaseTailwindBuildContext(plugins) {
  return plugins.flat(Infinity).map((plugin) => {
    if (plugin?.name !== BUILD_TRANSFORM) return plugin;
    const transform = plugin.transform;
    const handler = typeof transform === "function" ? transform : transform?.handler;
    if (typeof handler !== "function") return plugin;

    const holders = new Set();
    const release = () => {
      for (const holder of holders) holder.ctx = null;
      holders.clear();
    };
    const wrapped = async function (...args) {
      const holder = { ctx: this };
      holders.add(holder);
      const standIn = new Proxy(
        {},
        {
          get(_, key) {
            const ctx = holder.ctx;
            if (!ctx) return undefined;
            const value = ctx[key];
            return typeof value === "function" ? value.bind(ctx) : value;
          },
          has(_, key) {
            return holder.ctx ? key in holder.ctx : false;
          },
        },
      );
      return handler.apply(standIn, args);
    };

    const previousBuildEnd = plugin.buildEnd;
    const previousCloseBundle = plugin.closeBundle;
    return {
      ...plugin,
      transform: typeof transform === "function" ? wrapped : { ...transform, handler: wrapped },
      async buildEnd(...args) {
        try {
          if (typeof previousBuildEnd === "function") return await previousBuildEnd.apply(this, args);
        } finally {
          release();
        }
      },
      async closeBundle(...args) {
        try {
          if (typeof previousCloseBundle === "function") return await previousCloseBundle.apply(this, args);
        } finally {
          release();
        }
      },
    };
  });
}
