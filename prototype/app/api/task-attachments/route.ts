import {
  connected,
  loadWorkspace,
  actorFor,
  WorkspaceError,
} from "@/lib/airtable-workspace";
import { auth, authConfigured } from "@/auth";
import {
  attachmentConfig,
  airtableAttachments,
} from "@/lib/airtable-attachments";
import { attachmentHandler } from "@/lib/attachment-handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(request: Request) {
  if (connected()) {
    try {
      const email = authConfigured ? (await auth())?.user?.email : null;
      if (!email) throw new WorkspaceError(401, "Sign in to access files.");
      const { store } = await loadWorkspace();
      const actor = actorFor(store, email);
      const task = store.tasks.find(
        (task) => task.id === new URL(request.url).searchParams.get("task"),
      );
      const program = store.programs.find(
        (program) => program.id === task?.programId,
      );
      if (
        !task ||
        !program ||
        (actor.access === "External Partner" &&
          (task.owner !== actor.id ||
            actor.projectAccess === "all" ||
            !actor.projectAccess.includes(program.id)))
      )
        throw new WorkspaceError(403, "You cannot access this task's files.");
      if (
        request.method !== "GET" &&
        (program.archivedAt ||
          (actor.access !== "Admin" && task.owner !== actor.id))
      )
        throw new WorkspaceError(
          403,
          "Only assigned active tasks can be changed.",
        );
      return attachmentHandler(
        async () => email,
        new Set([email.toLowerCase()]),
        attachmentConfig(process.env)
          ? airtableAttachments(attachmentConfig(process.env)!)
          : null,
      )(request);
    } catch (error) {
      return Response.json(
        {
          error:
            error instanceof WorkspaceError
              ? error.message
              : "Files are temporarily unavailable.",
        },
        { status: error instanceof WorkspaceError ? error.status : 502 },
      );
    }
  }
  const config = attachmentConfig(process.env);
  const allowed = new Set(
    (process.env.ATTACHMENT_TEAM_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
  return attachmentHandler(
    async () => (authConfigured ? (await auth())?.user?.email : null),
    allowed,
    config ? airtableAttachments(config) : null,
  )(request);
}
export { handle as GET, handle as POST, handle as DELETE };
