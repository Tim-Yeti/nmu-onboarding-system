import { auth, authConfigured } from "@/auth";
import {
  attachmentConfig,
  airtableAttachments,
} from "@/lib/airtable-attachments";
import { attachmentHandler } from "@/lib/attachment-handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function handle(request: Request) {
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
