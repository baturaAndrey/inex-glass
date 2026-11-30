/**
 * One-off (30.11.2026): adds «Сантехнические перегородки из HPL» to the stored `navigation` global,
 * header catalog → «Конструкции» and footer → «Каталог». The seed never rewrites a stored global
 * and editors own the other rows, so exactly these two rows are added.
 *
 *   pnpm payload run scripts/ops/add-santeh-nav.ts                # dry run (default)
 *   pnpm payload run scripts/ops/add-santeh-nav.ts -- --apply     # write
 *
 * Idempotent: a menu that already links to the page is left alone. Refuses to write (exit 1) when a
 * target column is missing or ambiguous. After the write the global is read back and compared with
 * the plan, and the site cache is purged as the seed does: `SITE_URL` and `PAYLOAD_SECRET` must be
 * those of the running site. Nobody should edit the menu in the admin meanwhile.
 *
 * Top-level `await` on purpose: `payload run` exits as soon as the module body returns.
 */
import { isDeepStrictEqual } from "node:util";
import { SANTEH_PATH } from "@/lib/santeh/contract";
import { navigationLines, patchNavigation } from "@/lib/santeh/nav-patch";
import type { Navigation } from "@/payload-types";
import { getSeedContext, revalidateSite, SEED_REQUEST_CONTEXT } from "@/seed/context";
import type { SeedContext } from "@/seed/context";

const APPLY_FLAG = "--apply";
const DRY_RUN_FLAG = "--dry-run";
const PREFIX = "add-santeh-nav";

const log = (message: string): void => {
  process.stdout.write(`${message}\n`);
};

function parseApply(argv: readonly string[]): boolean {
  // `--` is the end-of-options marker of `payload run`.
  const flags = argv.filter((arg) => arg !== "--");
  const unknown = flags.filter((flag) => flag !== APPLY_FLAG && flag !== DRY_RUN_FLAG);
  if (unknown.length > 0) throw new Error(`неизвестные аргументы: ${unknown.join(" ")}`);
  if (flags.includes(APPLY_FLAG) && flags.includes(DRY_RUN_FLAG)) {
    throw new Error(`${APPLY_FLAG} и ${DRY_RUN_FLAG} исключают друг друга`);
  }
  return flags.includes(APPLY_FLAG);
}

const readNavigation = ({ payload }: SeedContext): Promise<Navigation> =>
  payload.findGlobal({ slug: "navigation", depth: 0, overrideAccess: true });

async function publishedPageId({ payload }: SeedContext): Promise<string | null> {
  const { docs } = await payload.find({
    collection: "pages",
    where: { path: { equals: SANTEH_PATH }, _status: { equals: "published" } },
    depth: 0,
    limit: 1,
    overrideAccess: true,
  });
  return docs[0]?.id ?? null;
}

/** Every row of the menus; changed ones are marked with «+» / «-». */
function printDiff(before: readonly string[], after: readonly string[]): void {
  const removed = before.filter((line) => !after.includes(line));
  for (const line of removed) log(`- ${line}`);
  for (const line of after) log(`${before.includes(line) ? " " : "+"} ${line}`);
}

function collectIds(value: unknown, ids = new Set<string>()): Set<string> {
  if (typeof value !== "object" || value === null) return ids;
  for (const [key, child] of Object.entries(value)) {
    if (key === "id" && typeof child === "string") ids.add(child);
    else collectIds(child, ids);
  }
  return ids;
}

/**
 * Value for the comparison of the plan with the stored result: without the timestamp, the ids of
 * the rows created now (unknown to the plan) and the empty values Payload adds to them.
 */
function comparable(value: unknown, knownIds: ReadonlySet<string>): unknown {
  if (Array.isArray(value)) return value.map((item) => comparable(item, knownIds));
  if (typeof value !== "object" || value === null) return value;
  const kept = Object.entries(value).filter(
    ([key, child]) =>
      key !== "updatedAt" &&
      !(key === "id" && !knownIds.has(String(child))) &&
      child !== null &&
      child !== undefined &&
      !(Array.isArray(child) && child.length === 0)
  );
  return Object.fromEntries(kept.map(([key, child]) => [key, comparable(child, knownIds)]));
}

async function main(apply: boolean): Promise<void> {
  const ctx = await getSeedContext({ log: (message) => log(`[${PREFIX}] ${message}`) });
  ctx.log(apply ? "режим: запись" : `режим: dry-run (запись — с ${APPLY_FLAG})`);

  const before = await readNavigation(ctx);
  const pageId = await publishedPageId(ctx);
  if (!pageId) ctx.log(`внимание: ${SANTEH_PATH} не опубликована, ссылки будут вести на 404`);

  const { data, actions } = patchNavigation(before, pageId);
  ctx.log(`шапка: ${actions.header}, подвал: ${actions.footer}`);
  if (actions.header === "present" && actions.footer === "present") {
    ctx.log("обе ссылки уже есть, изменений нет");
    return;
  }

  const planned: Navigation = { ...before, ...data };
  if (!apply) {
    printDiff(navigationLines(before), navigationLines(planned));
    ctx.log("ничего не записано");
    return;
  }

  await ctx.payload.updateGlobal({
    slug: "navigation",
    data,
    depth: 0,
    overrideAccess: true,
    context: SEED_REQUEST_CONTEXT,
  });
  const after = await readNavigation(ctx);
  printDiff(navigationLines(before), navigationLines(after));
  // The write has happened: the cache is purged even if the check below fails.
  await revalidateSite(ctx);

  const knownIds = collectIds(before);
  if (!isDeepStrictEqual(comparable(after, knownIds), comparable(planned, knownIds))) {
    throw new Error("после записи меню отличается от плана, сверьте вывод выше");
  }
  ctx.log("записано; остальные пункты и их id не изменились");
}

try {
  // `payload run` rewrites process.argv to [node, bin, ...positionals].
  await main(parseApply(process.argv.slice(2)));
  process.exit(0);
} catch (error) {
  console.error(`${PREFIX}: ошибка —`, error instanceof Error ? error.message : error);
  // Payload ValidationError carries the per-field details.
  const data = (error as { data?: unknown } | null)?.data;
  if (data) console.error(JSON.stringify(data, null, 2));
  process.exit(1);
}
