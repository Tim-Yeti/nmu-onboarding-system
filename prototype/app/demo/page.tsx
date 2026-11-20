import seed from "../../data/airtable-demo.json";
import { initialStore, type Store } from "../../lib/model";
import Workspace from "../workspace";
export default function Demo() {
  const sample = initialStore();
  const imported = seed as Store;
  const demoSeed: Store = {
    ...sample,
    programs: [...sample.programs, ...imported.programs],
    tasks: [...sample.tasks, ...imported.tasks],
    templates: [...(sample.templates ?? []), ...(imported.templates ?? [])],
  };
  return (
    <>
      <header className="account-bar">
        <span>Demo workspace · Sample projects and Airtable data</span>
        <a href="/" className="text-button">
          Sign in with Google
        </a>
      </header>
      <Workspace demo storageKey="nmu-airtable-demo-v2" seed={demoSeed} />
    </>
  );
}
