import { auth, authConfigured } from "@/auth";
import {
  actorFor,
  authorizeChange,
  connected,
  loadWorkspace,
  persistWorkspace,
  serialize,
  validateStore,
  visibleStore,
  WorkspaceError,
} from "@/lib/airtable-workspace";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
async function sessionEmail() {
  const email = authConfigured ? (await auth())?.user?.email : null;
  if (!email)
    throw new WorkspaceError(
      401,
      "Sign in with Google to open the shared workspace.",
    );
  if (!connected())
    throw new WorkspaceError(
      503,
      "The shared workspace has not been configured.",
    );
  return email;
}
function failure(error: unknown) {
  return Response.json(
    {
      error:
        error instanceof WorkspaceError
          ? error.message
          : "The workspace could not be saved. Reload and retry.",
    },
    {
      status:
        error instanceof WorkspaceError
          ? error.status
          : error instanceof SyntaxError
            ? 400
            : 502,
    },
  );
}
export async function GET() {
  try {
    const email = await sessionEmail();
    const { store } = await loadWorkspace();
    const actor = actorFor(store, email);
    return Response.json(
      { store: visibleStore(store, actor), userId: actor.id },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: Request) {
  try {
    const email = await sessionEmail();
    if (request.headers.get("origin") !== new URL(request.url).origin)
      throw new WorkspaceError(403, "Open the workspace to save changes.");
    if (Number(request.headers.get("content-length")) > 2_000_000)
      throw new WorkspaceError(413, "The workspace update is too large.");
    const raw = await request.text();
    if (raw.length > 2_000_000)
      throw new WorkspaceError(413, "The workspace update is too large.");
    const body = JSON.parse(raw);
    validateStore(body.before);
    validateStore(body.store);
    return await serialize(async () => {
      const { tables, store } = await loadWorkspace();
      const actor = actorFor(store, email);
      const next = authorizeChange(store, body.before, body.store, actor);
      validateStore(next);
      await persistWorkspace(tables, store, next);
      const saved = (await loadWorkspace()).store;
      const currentActor = actorFor(saved, email);
      return Response.json(
        { store: visibleStore(saved, currentActor), userId: currentActor.id },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    });
  } catch (error) {
    return failure(error);
  }
}
