import { auth, authConfigured, signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import Workspace from "./workspace";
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
        <section className="login-card">
          <div className="eyebrow">NO MORE UNDER</div>
          <h1>Welcome to your program workspace</h1>
          <p>Sign in with your Google account to continue.</p>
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
            Demo programs use fictional data. Google sign-in confirms your
            account; workspace roles and tasks remain a local prototype.
          </small>
        </section>
      </main>
    );
  return (
    <>
      <header className="account-bar">
        <span>
          Signed in as {session.user.name} · {session.user.email}
        </span>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <button className="secondary">Sign out</button>
        </form>
      </header>
      <Workspace
        signedIn
        key={session.user.email}
        storageKey={`nmu-account-v1:${session.user.email}`}
      />
    </>
  );
}
