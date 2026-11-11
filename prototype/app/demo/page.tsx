import Workspace from "../workspace";
export default function Demo() {
  return (
    <>
      <header className="account-bar">
        <span>Demo workspace · fictional users</span>
        <a href="/" className="text-button">
          Sign in with Google
        </a>
      </header>
      <Workspace demo />
    </>
  );
}
