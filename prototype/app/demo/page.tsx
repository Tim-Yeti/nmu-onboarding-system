import seed from "../../data/airtable-demo.json";
import { addDays, createCustomTask, initialStore, type Store } from "../../lib/model";
import Workspace from "../workspace";
export default function Demo() {
  const sample = initialStore();
  const imported = seed as Store;
  const partnerProgram = sample.programs.find((program) => program.id === "p1")!;
  const partnerTasks = [
    createCustomTask("p1", {
      name: "Confirm partner site arrival details",
      description: "Confirm the partner contact, arrival time, entrance, and on-site meeting point. Add any changes to the task notes.",
      due: addDays(partnerProgram.start, -7),
      owner: "jordan",
    }, "demo-jordan-arrival"),
    createCustomTask("p1", {
      name: "Share partner feedback after the program",
      description: "Collect feedback from the partner team about the program and note what should change for the next series.",
      due: addDays(partnerProgram.start, 7),
      owner: "jordan",
      phase: "After program",
    }, "demo-jordan-feedback"),
  ];
  const demoSeed: Store = {
    ...sample,
    programs: [...sample.programs, ...imported.programs],
    tasks: [...sample.tasks, ...partnerTasks, ...imported.tasks],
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
