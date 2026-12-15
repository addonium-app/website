// /updates/latest.json — the updater manifest (main repo ADR-0008).
// getStaticPaths returns no paths when there is no valid release, so the file
// is simply absent (404) rather than partial.
import type { APIRoute, GetStaticPaths } from "astro";
import { getManifest, type UpdaterManifest } from "../../lib/manifest";

export const getStaticPaths = (async () => {
  const manifest = await getManifest();
  return manifest ? [{ params: { name: "latest" }, props: { manifest } }] : [];
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ manifest: UpdaterManifest }> = ({ props }) =>
  new Response(JSON.stringify(props.manifest, null, 2) + "\n", {
    headers: { "Content-Type": "application/json" },
  });
