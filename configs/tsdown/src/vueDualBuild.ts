import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import type { Rolldown } from 'tsdown';

type OutputBundle = Rolldown.OutputBundle;
type OutputChunk = Rolldown.OutputChunk;
type Plugin = Rolldown.Plugin;

/**
 * One way of compiling the Vue SFCs of a package.
 */
interface Mode {
  /** Query and virtual-file marker, like `vapor`. */
  name: string;
  /** Output folder for this mode's entries, like `vapor`. */
  outDir: string;
  /** Extra options for this mode's Vue plugin instance. */
  vue: Record<string, unknown>;
  /** Whether its entries must stay free of VDOM-only APIs (server output may use them). */
  client: boolean;
}

export interface VueDualBuildOptions<VueOptions extends object> {
  /** Absolute path of the source root, like `<package>/src`. */
  root: string;
  /**
   * Component folders, relative to `root`, that also get Vapor entries
   * (`vapor/<folder>/index` and `vapor-ssr/<folder>/index`), built from the
   * same `<folder>/index.ts`.
   */
  components: string[];
  /**
   * Modules replaced in the Vapor builds: source file → replacement, both
   * relative to `root`, like `{ 'internal/primitive/index.ts': 'internal/primitive/index.vapor.ts' }`.
   */
  overrides?: Record<string, string>;
  /** The Vue plugin factory, `unplugin-vue/rolldown`. */
  vue: (options: VueOptions) => Plugin | Plugin[];
  /** Options every Vue plugin instance gets. */
  vueOptions?: VueOptions;
  /** A `@vue/compiler-sfc` with Vapor support (Vue 3.6+), like `vue-vapor/compiler-sfc`. */
  vaporCompiler: unknown;
  /**
   * Names imported from `vue` that must never reach a Vapor entry.
   *
   * @default VDOM_ONLY_VUE_APIS
   */
  forbidden?: readonly string[];
}

export interface VueDualBuild {
  /** The plugins: the Vue plugin instances plus the router and the checks. Replace your own Vue plugin with them. */
  plugins: Plugin[];
  /** Extra Rolldown inputs, the Vapor entries. Merge them into `inputOptions.input`. */
  input: Record<string, string>;
}

/** `vue` exports that only work with the virtual DOM renderer. */
export const VDOM_ONLY_VUE_APIS = [
  'h',
  'cloneVNode',
  'createVNode',
  'createElementVNode',
  'createBlock',
  'createElementBlock',
  'openBlock',
  'renderSlot',
  'withCtx',
  'getCurrentInstance',
  'resolveComponent',
  'resolveDynamicComponent',
  'defineAsyncComponent',
] as const;

const PREFIX = '\0vue-dual:';
const SERVER_RENDERER = /^(?:vue\/server-renderer|@vue\/server-renderer)$/;
const SOURCE_EXTENSIONS = ['.ts', '.vue'];
// Static and dynamic import specifiers; `import type` / `export type` are left out.
const IMPORT_RE = /(?:^|[\s;}])(?:import(?!\s+type\s)[\s\S]*?\sfrom\s*|import\s*|export(?!\s+type\s)\s*(?:\*(?:\s+as\s+\w+)?|\{[\s\S]*?\})\s*from\s*)['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

function stripQuery(id: string): [path: string, query: string] {
  const index = id.indexOf('?');
  return index === -1 ? [id, ''] : [id.slice(0, index), id.slice(index + 1)];
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);

    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '__test__')
        walk(path, out);
    }
    else if (SOURCE_EXTENSIONS.some(ext => entry.name.endsWith(ext)) && !entry.name.endsWith('.d.ts')) {
      out.push(path);
    }
  }

  return out;
}

function resolveRelative(from: string, specifier: string): string | undefined {
  if (!specifier.startsWith('.'))
    return undefined;

  const base = resolve(dirname(from), specifier);

  for (const candidate of [base, `${base}.ts`, join(base, 'index.ts')]) {
    if (existsSync(candidate) && SOURCE_EXTENSIONS.some(ext => candidate.endsWith(ext)))
      return candidate;
  }

  return undefined;
}

/**
 * TypeScript modules that import an SFC or an overridden module, directly or
 * through other modules. Those need a copy per mode; every other module is
 * shared by all modes, so composables and contexts are the same module
 * instances in VDOM and Vapor.
 */
function findVueDependents(root: string, overridden: ReadonlySet<string>): Set<string> {
  const edges = new Map<string, string[]>();

  for (const file of walk(root)) {
    const code = readFileSync(file, 'utf8');
    const deps: string[] = [];

    for (const match of code.matchAll(IMPORT_RE)) {
      const target = resolveRelative(file, match[1] ?? match[2]!);

      if (target)
        deps.push(target);
    }

    edges.set(file, deps);
  }

  const dependents = new Set<string>();
  let changed = true;

  while (changed) {
    changed = false;

    for (const [file, deps] of edges) {
      if (!file.endsWith('.ts') || dependents.has(file))
        continue;

      if (deps.some(dep => dep.endsWith('.vue') || overridden.has(dep) || dependents.has(dep))) {
        dependents.add(file);
        changed = true;
      }
    }
  }

  return dependents;
}

function importedVueNames(code: string): string[] {
  const names: string[] = [];

  for (const match of code.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]vue['"]/g)) {
    for (const part of match[1]!.split(',')) {
      const name = part.trim().split(/\s+as\s+/)[0]!.trim();

      if (name)
        names.push(name);
    }
  }

  return names;
}

/**
 * Builds a Vue component package for the virtual DOM and for Vapor from one
 * source, in one Rolldown build:
 *
 * - every SFC is compiled three times: VDOM, Vapor (client) and Vapor (SSR).
 *   The Vapor copies are virtual files next to the source (`X.__vapor__.vue`),
 *   so relative imports and type resolution work unchanged;
 * - TypeScript modules that never reach an SFC (composables, contexts) are
 *   shared, so the VDOM and Vapor entries use the same instances;
 * - `overrides` swap modules in the Vapor builds, like a renderer-specific `Primitive`;
 * - the client Vapor entries are checked not to import VDOM-only `vue` APIs; all
 *   Vapor entries get
 *   declaration files re-exporting the VDOM entry's types.
 */
export function vueDualBuild<VueOptions extends object>(options: VueDualBuildOptions<VueOptions>): VueDualBuild {
  const root = resolve(options.root);
  const forbidden = new Set(options.forbidden ?? VDOM_ONLY_VUE_APIS);
  const overrides = new Map(Object.entries(options.overrides ?? {}).map(([from, to]) => [join(root, from), join(root, to)]));

  const modes: Mode[] = [
    { name: 'vapor', outDir: 'vapor', client: true, vue: { compiler: options.vaporCompiler, features: { vapor: true } } },
    // Server render functions run on `@vue/server-renderer`, which renders their VNode helpers itself.
    { name: 'vapor-ssr', outDir: 'vapor-ssr', client: false, vue: { compiler: options.vaporCompiler, features: { vapor: true }, ssr: true } },
  ];

  const virtualSuffix = (mode: Mode) => `.__${mode.name}__.vue`;
  const virtualPattern = (mode: Mode) => new RegExp(`\\.__${mode.name}__\\.vue(?:$|\\?)`);
  const anyVirtual = /\.__vapor(?:-ssr)?__\.vue(?:$|\?)/;

  const modeOf = (id: string): Mode | undefined => {
    if (id.startsWith(PREFIX))
      return modes.find(mode => id === `${PREFIX}${mode.name}`);

    const [path, query] = stripQuery(id);
    return modes.find(mode => path.endsWith(virtualSuffix(mode)) || query === mode.name);
  };

  const originalOf = (id: string): string => {
    const [path] = stripQuery(id);
    const mode = modes.find(m => path.endsWith(virtualSuffix(m)));
    return mode ? `${path.slice(0, -virtualSuffix(mode).length)}.vue` : path;
  };

  const input: Record<string, string> = {};
  const vaporEntries = new Map<string, { mode: Mode; component?: string }>();

  for (const mode of modes) {
    for (const component of options.components) {
      const name = `${mode.outDir}/${component}/index`;
      const index = join(root, component, 'index.ts');
      input[name] = `${overrides.get(index) ?? index}?${mode.name}`;
      vaporEntries.set(name, { mode, component });
    }

    input[`${mode.outDir}/index`] = `${PREFIX}${mode.name}`;
    vaporEntries.set(`${mode.outDir}/index`, { mode });
  }

  let vueDependents = new Set<string>();

  const router: Plugin = {
    name: 'vue-dual-build:router',

    buildStart() {
      vueDependents = findVueDependents(root, new Set(overrides.keys()));

      for (const mode of modes) {
        for (const file of walk(root)) {
          if (file.endsWith(virtualSuffix(mode)))
            this.error(`${relative(root, file)} collides with the virtual ${mode.name} copy of an SFC; rename it.`);
        }
      }
    },

    resolveId: {
      order: 'pre',
      async handler(source, importer, extra) {
        // Server render functions import the renderer; it belongs to the app, like `vue`.
        if (SERVER_RENDERER.test(source))
          return { id: source, external: true };

        if (modeOf(source) && (source.startsWith(PREFIX) || !importer))
          return source;

        if (!importer)
          return null;

        const mode = modeOf(importer);

        if (!mode)
          return null;

        const resolved = await this.resolve(source, originalOf(importer), { ...extra, skipSelf: true });

        if (!resolved || resolved.external)
          return resolved;

        const [file] = stripQuery(resolved.id);

        if (!file.startsWith(root + sep))
          return resolved;

        const target = overrides.get(file) ?? file;

        if (target.endsWith('.vue'))
          return `${target.slice(0, -'.vue'.length)}${virtualSuffix(mode)}`;

        if (overrides.has(file) || vueDependents.has(target))
          return `${target}?${mode.name}`;

        return target;
      },
    },

    load(id) {
      if (id.startsWith(PREFIX)) {
        const mode = modeOf(id)!;
        return options.components
          .map(component => join(root, component, 'index.ts'))
          .map(index => `export * from ${JSON.stringify(`${overrides.get(index) ?? index}?${mode.name}`)};`)
          .join('\n') || 'export {};';
      }

      const mode = modeOf(id);

      if (!mode)
        return null;

      const [path, query] = stripQuery(id);

      if (!query && path.endsWith(virtualSuffix(mode)))
        return readFileSync(originalOf(path), 'utf8');

      if (query === mode.name && path.endsWith('.ts'))
        return { code: readFileSync(path, 'utf8'), moduleType: 'ts' };

      return null;
    },
  };

  // The virtual file names must not leak into component names (devtools,
  // warnings) or the SSR module ids: map them back to the source names.
  const names: Plugin = {
    name: 'vue-dual-build:names',
    transform: {
      order: 'post',
      handler(code, id) {
        const mode = modeOf(id);
        const [path, query] = stripQuery(id);

        if (!mode || query || !path.endsWith(virtualSuffix(mode)))
          return null;

        const marker = virtualSuffix(mode).slice(0, -'.vue'.length);
        return { code: code.replaceAll(`${marker}.vue`, '.vue').replaceAll(`${marker}"`, '"'), map: null };
      },
    },
  };

  const checks: Plugin = {
    name: 'vue-dual-build:checks',

    generateBundle(_, bundle: OutputBundle) {
      const chunks = new Map<string, OutputChunk>();

      for (const output of Object.values(bundle)) {
        if (output.type === 'chunk')
          chunks.set(output.fileName, output);
      }

      const problems: string[] = [];

      for (const chunk of chunks.values()) {
        const entry = chunk.isEntry ? vaporEntries.get(chunk.name) : undefined;

        if (!entry)
          continue;

        // Every chunk the Vapor entry loads, statically or dynamically.
        const seen = new Set<string>();
        const queue = [chunk.fileName];

        while (queue.length > 0) {
          const fileName = queue.pop()!;

          if (seen.has(fileName))
            continue;

          seen.add(fileName);
          const current = chunks.get(fileName);

          if (current)
            queue.push(...current.imports, ...current.dynamicImports);
        }

        for (const fileName of entry.mode.client ? seen : []) {
          const bad = importedVueNames(chunks.get(fileName)?.code ?? '').filter(name => forbidden.has(name));

          if (bad.length > 0)
            problems.push(`${chunk.fileName} → ${fileName}: ${bad.join(', ')}`);
        }

        // Types: the Vapor entry has the same API as the VDOM one.
        const dts = chunk.fileName.replace(/\.(m?js)$/, (_, ext: string) => `.d.${ext.replace('js', 'ts')}`);
        const vdom = entry.component ? `${entry.component}/index` : 'index';
        const depth = chunk.fileName.split('/').length - 1;
        const target = `${'../'.repeat(depth)}${vdom}${chunk.fileName.slice(chunk.fileName.lastIndexOf('.'))}`;
        const source = entry.component
          ? `export * from ${JSON.stringify(target)};\n`
          : `${options.components.map(c => `export * from ${JSON.stringify(`${'../'.repeat(depth)}${c}/index${chunk.fileName.slice(chunk.fileName.lastIndexOf('.'))}`)};`).join('\n') || 'export {};'}\n`;

        this.emitFile({ type: 'asset', fileName: dts, source });
      }

      if (problems.length > 0)
        this.error(`Vapor entries import VDOM-only Vue APIs:\n  ${problems.join('\n  ')}\nMove the code behind an override, or keep it out of what the Vapor entries import.`);
    },
  };

  const vue = (extra: Record<string, unknown>) => {
    const plugin = options.vue({ ...options.vueOptions, ...extra } as VueOptions);
    return Array.isArray(plugin) ? plugin : [plugin];
  };

  return {
    input,
    plugins: [
      router,
      ...vue({ exclude: [anyVirtual] }),
      ...modes.flatMap(mode => vue({ ...mode.vue, include: [virtualPattern(mode)] })),
      names,
      checks,
    ],
  };
}
