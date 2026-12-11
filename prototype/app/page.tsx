import { connected } from "@/lib/airtable-workspace";
import { loadAirtableRegions } from "@/lib/airtable-regions";
import { auth, authConfigured, signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import Workspace from "./workspace";
import "./sign-in.css";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const session = authConfigured ? await auth() : null;
  if (!session?.user)
    return (
      <main className="login-screen">
        <figure className="login-photo">
          <img src="/brand/signin-swim.webp" alt="A swim instructor guiding children in the pool" fetchPriority="high" />
          <figcaption>Swim Safely Series</figcaption>
        </figure>
        <section className="login-card" aria-labelledby="login-title">
          <img className="login-logo" src="/brand/nmu-logo.png" alt="No More Under" width={168} />
          <div className="eyebrow">PROGRAM WORKSPACE</div>
          <h1 id="login-title">Welcome to your program workspace</h1>
          <p>Plan swim programs, coordinate your team, and track what’s next.</p>
          {error && (
            <p role="alert">
              Sign-in did not complete. Please try again with a verified Google
              account.
            </p>
          )}
          {authConfigured ? (
            <form
              action={async () => {
                "use server";
                try {
                  await signIn("google", { redirectTo: "/" });
                } catch (error) {
                  if (error instanceof AuthError) redirect('/?error=SignInFailed');
                  throw error;
                }
              }}
            >
              <button className="primary">Sign in with Google</button>
            </form>
          ) : (
            <p role="status">
              Google sign-in is not configured yet. The project owner needs to
              finish account setup.
            </p>
          )}
          <a className="text-button" href="/demo">
            Explore the demo
          </a>
          <small>
            Explore with sample data. Changes are saved in this browser.
          </small>
        </section>
      </main>
    );
  const regions = await loadAirtableRegions(session.user.email);
  return (
    <>
      {regions && (
        <section className="account-bar" aria-label="Airtable regions">
          <span><strong>Airtable regions</strong> · {regions.status === "ready"
            ? regions.names.join(", ") || "No regions yet"
            : "Temporarily unavailable"}</span>
        </section>
      )}
      <Workspace
        accountMenu={
          <details className="workspace-account">
            <summary>Account</summary>
            <div>
              <strong>{session.user.name}</strong>
              <span>{session.user.email}</span>
              <form action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}>
                <button className="secondary">Sign out</button>
              </form>
            </div>
          </details>
        }
        signedIn
        shared={connected()}
        key={session.user.email}
        storageKey={`nmu-account-v1:${session.user.email}`}
      />
    </>
  );
}
