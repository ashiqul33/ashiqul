/**
 * Non-interactive migration runner, used by `npm run build` before `next build`.
 *
 * `payload migrate` prompts (and silently exits 0 when it can't) if the database
 * was ever dev-pushed, i.e. `payload_migrations` holds a `batch = -1` marker.
 * That would skip migrations in Docker/CI, so this script removes the marker
 * (Payload's own migrate ignores it anyway) and runs pending migrations.
 */
import config from "@payload-config";
import { getPayload } from "payload";

import { migrations } from "../migrations";

const run = async (): Promise<void> => {
  const payload = await getPayload({ config });

  const devMarkers = await payload.delete({
    collection: "payload-migrations",
    where: { batch: { equals: -1 } },
  });
  if (devMarkers.docs.length) {
    payload.logger.info(`Removed ${devMarkers.docs.length} dev-push marker(s) from payload_migrations`);
  }

  await payload.db.migrate({ migrations });
};

// `payload run` exits once this module finishes importing, so await at top level.
try {
  await run();
  process.exit(0);
} catch (err) {
  console.error("Migration failed:", err);
  process.exit(1);
}
