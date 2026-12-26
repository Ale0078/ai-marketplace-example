import { REPO } from '../config';

// Everything here ends up in someone's terminal, so names are checked again at the last step.
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const isKebabCase = (name: string) => KEBAB.test(name);

function ref(plugin: string, marketplace: string): string {
  if (!isKebabCase(plugin)) throw new Error(`Not a kebab-case plugin name: ${JSON.stringify(plugin)}`);
  return `${plugin}@${marketplace}`;
}

export const addMarketplaceInSession = `/plugin marketplace add ${REPO}`;

export const installInSession = (plugin: string, marketplace: string) =>
  `/plugin install ${ref(plugin, marketplace)}`;

export const bundleForMe = (plugins: string[], marketplace: string) =>
  [
    `claude plugin marketplace add ${REPO}`,
    ...plugins.map((p) => `claude plugin install ${ref(p, marketplace)}`),
  ].join('\n');

export const bundleForTeammate = (plugins: string[], marketplace: string) =>
  plugins.map((p) => `claude plugin install ${ref(p, marketplace)} --scope project`).join('\n');

export const bundleSettings = (plugins: string[], marketplace: string) =>
  JSON.stringify(
    {
      extraKnownMarketplaces: { [marketplace]: { source: { source: 'github', repo: REPO } } },
      enabledPlugins: Object.fromEntries(plugins.map((p) => [ref(p, marketplace), true])),
    },
    null,
    2,
  );

/** Splits `?plugins=a,b` into names the catalog knows and names it doesn't. */
export function parseSharedBundle(value: string, known: Iterable<string>) {
  const names = [...new Set(value.split(',').map((n) => n.trim()).filter(Boolean))];
  const catalog = new Set(known);
  return {
    plugins: names.filter((n) => catalog.has(n)),
    unknown: names.filter((n) => !catalog.has(n)),
  };
}
