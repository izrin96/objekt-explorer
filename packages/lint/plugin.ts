// Local oxlint rules for conventions the built-in rules cannot express. Each rule replaces a line
// of AGENTS.md prose, so an agent learns the rule from the lint error instead of a document.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

// oxlint ships no plugin types; these cover the ESTree fields the rules read.
type Node = { type: string; parent?: Node; [key: string]: any };
type Context = {
  filename: string;
  options: any[];
  report(descriptor: { node: Node; message: string }): void;
};
type Rule = {
  meta?: { schema: unknown };
  create(context: Context): Record<string, (node: any) => void>;
};

const keyName = (property: Node): string | undefined =>
  property.type === "Property" && !property.computed
    ? (property.key.name ?? property.key.value)
    : undefined;

const calleeName = (call: Node): string | undefined =>
  call.callee.type === "Identifier"
    ? call.callee.name
    : call.callee.type === "MemberExpression"
      ? call.callee.property.name
      : undefined;

const zodNamespaceImport: Rule = {
  create(context) {
    return {
      ImportDeclaration(node) {
        if (!/^zod(\/|$)/.test(node.source.value)) return;
        for (const specifier of node.specifiers) {
          if (specifier.type === "ImportSpecifier" && specifier.imported.name === "z") {
            context.report({
              node: specifier,
              message: 'Import zod as a namespace: `import * as z from "zod"`.',
            });
          }
        }
      },
    };
  },
};

// a subclass of Error is how JavaScript names an error type, so it stays allowed
const noEnumOrClass: Rule = {
  create(context) {
    const checkClass = (node: Node) => {
      if (node.superClass?.type === "Identifier" && node.superClass.name.endsWith("Error")) return;
      context.report({
        node,
        message: "Use functions and plain objects instead of a class (an Error subclass is fine).",
      });
    };
    return {
      TSEnumDeclaration(node) {
        context.report({
          node,
          message: "Use an `as const` object or a union instead of an enum.",
        });
      },
      ClassDeclaration: checkClass,
      ClassExpression: checkClass,
    };
  },
};

const noAsChild: Rule = {
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.name !== "asChild") return;
        context.report({
          node,
          message:
            "`asChild` is Radix's API and does nothing in Base UI: pass the element through `render` (`<DialogTrigger render={<Button />}>`).",
        });
      },
    };
  },
};

const suspenseQueriesEnabled: Rule = {
  create(context) {
    return {
      Property(node) {
        if (keyName(node) !== "enabled") return;
        for (let parent = node.parent; parent; parent = parent.parent) {
          if (parent.type === "CallExpression" && calleeName(parent) === "useSuspenseQueries") {
            context.report({
              node,
              message:
                "`useSuspenseQueries` has no `enabled`: a disabled query suspends forever. Fetch unconditionally and ignore the result when it does not apply.",
            });
            return;
          }
        }
      },
    };
  },
};

const moduleText = new Map<string, string>();

// a local import's source, "" when it is a package or cannot be found; `@/` is the file's `src/`
function readLocalModule(fromFile: string, source: string): string {
  let base: string;
  if (source.startsWith("@/")) {
    const src = fromFile.indexOf("/src/");
    if (src < 0) return "";
    base = join(fromFile.slice(0, src + 5), source.slice(2));
  } else if (source.startsWith(".")) {
    base = resolve(dirname(fromFile), source);
  } else {
    return "";
  }
  const cached = moduleText.get(base);
  if (cached !== undefined) return cached;
  let text = "";
  for (const path of [`${base}.ts`, `${base}.tsx`, join(base, "index.ts")]) {
    if (existsSync(path)) {
      text = readFileSync(path, "utf8");
      break;
    }
  }
  moduleText.set(base, text);
  return text;
}

// a module in stores/ also exports plain hooks, so a hook counts only when Zustand's create makes it
const storeSelector: Rule = {
  create(context) {
    const hooks = new Set<string>();
    return {
      ImportDeclaration(node) {
        const named = node.specifiers.filter(
          (specifier: Node) =>
            specifier.type === "ImportSpecifier" && /^use[A-Z]/.test(specifier.imported.name),
        );
        if (named.length === 0) return;
        const text = readLocalModule(context.filename, node.source.value);
        for (const specifier of named) {
          if (new RegExp(`export const ${specifier.imported.name}\\s*=\\s*create\\b`).test(text)) {
            hooks.add(specifier.local.name);
          }
        }
      },
      CallExpression(node) {
        if (node.callee.type !== "Identifier" || !hooks.has(node.callee.name)) return;
        if (node.arguments.length > 0) return;
        context.report({
          node,
          message: `Read a Zustand store through a selector (\`${node.callee.name}((s) => s.field)\`): the whole store re-renders on every change.`,
        });
      },
    };
  },
};

// a string literal or template part, checked against one class-name pattern
function stringRule(pattern: RegExp, message: string): Rule {
  return {
    create(context) {
      const check = (node: Node, text: unknown) => {
        if (typeof text === "string" && pattern.test(text)) context.report({ node, message });
      };
      return {
        Literal: (node) => check(node, node.value),
        TemplateElement: (node) => check(node, node.value.cooked),
      };
    },
  };
}

const CLASS_START = String.raw`(^|[\s:"'\`!])`;
const COLOUR_PREFIX = String.raw`(?:bg|text|border(?:-[trblxyse])?|ring|ring-offset|outline|fill|stroke|from|via|to|divide|decoration|shadow|accent|caret|placeholder)`;
const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";

const noSubtleToken = stringRule(
  new RegExp(
    CLASS_START +
      String.raw`(?:bg|text|border|ring|outline|fill|stroke|from|via|to|divide|decoration|shadow)-[a-z0-9-]+-subtle\b`,
  ),
  "There is no `*-subtle` token: a tint is an opacity modifier on the fill (`bg-destructive/8`).",
);

// calc(), var(), cqi and dvh values do not match: only a fixed px or rem number does
const noArbitrarySpacing = stringRule(
  new RegExp(
    CLASS_START +
      String.raw`-?(?:[pm][trblxyse]?|gap(?:-[xy])?|space-[xy])-\[\d+(?:\.\d+)?(?:px|rem)\]`,
  ),
  "Use the theme spacing scale (`p-2`, `gap-3`) instead of an arbitrary px or rem value; calc(), var() and container or viewport units may stay arbitrary.",
);

const noRawPalette = stringRule(
  new RegExp(
    CLASS_START +
      `-?${COLOUR_PREFIX}-(?:${PALETTE})-(?:50|100|200|300|400|500|600|700|800|900|950)(?![\\w-])`,
  ),
  "Use the theme's colour tokens (`bg-muted`, `text-destructive`, `border-input`), not a raw Tailwind palette colour; a tint is an opacity modifier on the token (`bg-destructive/8`).",
);

const LINK_WRITE_CALLS = new Set(["set", "values", "onConflictDoUpdate"]);

function touchesKey(node: Node | undefined, key: string): boolean {
  if (!node) return false;
  switch (node.type) {
    case "ObjectExpression":
      return node.properties.some(
        (property: Node) => keyName(property) === key || touchesKey(property.value, key),
      );
    case "ConditionalExpression":
      return touchesKey(node.consequent, key) || touchesKey(node.alternate, key);
    case "LogicalExpression":
      return touchesKey(node.left, key) || touchesKey(node.right, key);
    case "ArrayExpression":
      return node.elements.some((element: Node) => touchesKey(element, key));
    default:
      return false;
  }
}

// `X` or `schema.X`
const tableName = (node: Node | undefined): string | undefined =>
  node?.type === "Identifier"
    ? node.name
    : node?.type === "MemberExpression" && !node.computed
      ? node.property.name
      : undefined;

// the `insert`, `update` or `delete` a builder chain starts with, when it targets `table`
function writeOf(node: Node, table: string): string | undefined {
  for (let call = node; call?.type === "CallExpression"; call = call.callee.object) {
    if (call.callee.type !== "MemberExpression") return undefined;
    const name = call.callee.property.name;
    if (["insert", "update", "delete"].includes(name) && tableName(call.arguments[0]) === table) {
      return name;
    }
  }
  return undefined;
}

function isUserAddressWrite(node: Node): boolean {
  const op = writeOf(node, "userAddress");
  return op === "update" || op === "insert";
}

const userAddressLinkWrite: Rule = {
  create(context) {
    return {
      CallExpression(node) {
        if (node.callee.type !== "MemberExpression") return;
        if (!LINK_WRITE_CALLS.has(node.callee.property.name)) return;
        if (!touchesKey(node.arguments[0], "userId") || !isUserAddressWrite(node.callee.object))
          return;
        context.report({
          node,
          message:
            "Change `user_address.user_id` only through `services/account/cosmo-link.ts` or `services/moderation/links.ts`: they keep `address_link_event` and the relink cooldown.",
        });
      },
    };
  },
};

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// every cron job runs under safeRun, which holds its Valkey lock and logs a failure
const cronSafeRun: Rule = {
  create(context) {
    const wrapped = new Set<string>();
    const cronCalls: Node[] = [];
    const isSafeRun = (node: Node | undefined) =>
      node?.type === "CallExpression" && calleeName(node) === "safeRun";
    return {
      VariableDeclarator(node) {
        if (node.id.type === "Identifier" && isSafeRun(node.init)) wrapped.add(node.id.name);
      },
      CallExpression(node) {
        if (node.callee.type === "Identifier" && node.callee.name === "cron") cronCalls.push(node);
        if (node.callee.type === "Identifier" && node.callee.name === "safeRun") {
          const tag = node.arguments[0];
          if (tag?.type !== "Literal" || typeof tag.value !== "string" || !KEBAB.test(tag.value)) {
            context.report({
              node: tag ?? node,
              message:
                'The first argument of `safeRun` is the job\'s log tag and lock name: a kebab-case string literal (`safeRun("price-history", job)`).',
            });
          }
        }
      },
      "Program:exit"() {
        for (const call of cronCalls) {
          const job = call.arguments[1];
          if (isSafeRun(job) || (job?.type === "Identifier" && wrapped.has(job.name))) continue;
          context.report({
            node: call,
            message:
              "Register a cron job through `safeRun(tag, job)`: it runs the job under its Valkey lock and logs a failure instead of crashing the worker.",
          });
        }
      },
    };
  },
};

type TableWriterOption = {
  table: string;
  ops: ("insert" | "update" | "delete")[];
  files: string[];
  why: string;
  // restricts the option to writes that set this column of the table
  column?: string;
};

const globRegex = (glob: string) =>
  new RegExp(
    "(^|/)" +
      glob
        .split("**")
        .map((part) => part.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*"))
        .join(".*") +
      "$",
  );

// each option names a table and the files allowed to write it (an empty list is nowhere), so a
// new writer cannot appear beside the one place that keeps the table's invariants
// a Drizzle database or transaction handle, so `set.delete(user)` on a plain Set stays legal
const isQueryBuilder = (node: Node) =>
  node.type === "Identifier" && /^(db|tx|trx|indexer)$/.test(node.name);

const tableWriter: Rule = {
  meta: { schema: [{ type: "object" }] },
  create(context) {
    const options = (context.options[0]?.tables ?? []) as TableWriterOption[];
    const file = context.filename.replaceAll("\\", "/");
    const report = (node: Node, option: TableWriterOption, op: string) => {
      if (option.files.some((glob) => globRegex(glob).test(file))) return;
      const where = option.files.length > 0 ? `only in ${option.files.join(", ")}` : "nowhere";
      const target = option.column ? `${option.table}.${option.column}` : option.table;
      context.report({
        node,
        message: `${op} on \`${target}\` is allowed ${where}: ${option.why}`,
      });
    };
    return {
      CallExpression(node) {
        if (node.callee.type !== "MemberExpression") return;
        const method = node.callee.property.name;
        for (const option of options) {
          if (option.column) {
            if (!LINK_WRITE_CALLS.has(method)) continue;
            const op = writeOf(node.callee.object, option.table);
            if (
              op &&
              option.ops.includes(op as never) &&
              touchesKey(node.arguments[0], option.column)
            ) {
              report(node, option, op);
            }
          } else if (
            option.ops.includes(method) &&
            isQueryBuilder(node.callee.object) &&
            tableName(node.arguments[0]) === option.table
          ) {
            report(node, option, method);
          }
        }
      },
    };
  },
};

const isSentryInit = (call: Node, initImports: Set<string>) =>
  (call.callee.type === "MemberExpression" &&
    call.callee.object.type === "Identifier" &&
    call.callee.object.name === "Sentry" &&
    call.callee.property.name === "init") ||
  (call.callee.type === "Identifier" && initImports.has(call.callee.name));

// every Sentry event leaves through the scrubber in @repo/lib/error-scrub, so an init without a
// `beforeSend` would send raw events
const sentryInitScrubbed: Rule = {
  create(context) {
    const initImports = new Set<string>();
    return {
      ImportDeclaration(node) {
        if (!/^@sentry\//.test(node.source.value)) return;
        for (const specifier of node.specifiers) {
          if (specifier.type === "ImportSpecifier" && specifier.imported.name === "init") {
            initImports.add(specifier.local.name);
          }
        }
      },
      CallExpression(node) {
        if (!isSentryInit(node, initImports)) return;
        const options = node.arguments[0];
        if (options?.type !== "ObjectExpression") return;
        const hasSpread = options.properties.some((p: Node) => p.type === "SpreadElement");
        if (hasSpread || options.properties.some((p: Node) => keyName(p) === "beforeSend")) return;
        context.report({
          node: options,
          message:
            "`Sentry.init` needs a `beforeSend` that passes the event through `scrubEvent` from `@repo/lib/error-scrub`: unscrubbed events carry private fields.",
        });
      },
    };
  },
};

export default {
  meta: { name: "repo" },
  rules: {
    "zod-namespace-import": zodNamespaceImport,
    "no-enum-or-class": noEnumOrClass,
    "no-as-child": noAsChild,
    "suspense-queries-enabled": suspenseQueriesEnabled,
    "store-selector": storeSelector,
    "no-subtle-token": noSubtleToken,
    "user-address-link-write": userAddressLinkWrite,
    "cron-safe-run": cronSafeRun,
    "no-arbitrary-spacing": noArbitrarySpacing,
    "no-raw-palette": noRawPalette,
    "table-writer": tableWriter,
    "sentry-init-scrubbed": sentryInitScrubbed,
  },
};
