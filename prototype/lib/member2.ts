import type { Profile, Status, Step, Store, Task } from "./model";

export function saveTemplate(store: Store, template: Profile): Store {
  const templates = store.templates ?? [];
  const index = templates.findIndex(({ id }) => id === template.id);
  const saved = {
    ...template,
    steps: template.steps.map((step) => ({ ...step })),
  };
  return {
    ...store,
    templates:
      index < 0
        ? [...templates, saved]
        : templates.map((item, i) => (i === index ? saved : item)),
  };
}

export function duplicateTemplate(template: Profile, id: string): Profile {
  return {
    ...template,
    id,
    name: `${template.name} (copy)`,
    steps: template.steps.map((step) => ({ ...step })),
  };
}

export function removeTemplateStep(steps: Step[], id: string): Step[] {
  return steps
    .filter((step) => step.id !== id)
    .map((step) =>
      step.prerequisite === id ? { ...step, prerequisite: undefined } : step,
    );
}

export function resourceUrls(input: string): string[] {
  const urls = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return [
    ...new Set(
      urls.map((value) => {
        let url: URL;
        try {
          url = new URL(value);
        } catch {
          throw new Error(
            "Enter a full URL starting with https:// or http:// on each line.",
          );
        }
        if (
          !["http:", "https:"].includes(url.protocol) ||
          url.username ||
          url.password
        )
          throw new Error(
            "Resource links must use HTTP or HTTPS without embedded credentials.",
          );
        return url.href;
      }),
    ),
  ];
}

export function updateCompletion(
  task: Task,
  status: Status,
  actor: string,
  at: string,
): Task {
  return {
    ...task,
    status,
    completedAt:
      status === "Done"
        ? task.status === "Done"
          ? task.completedAt
          : at
        : undefined,
    completedBy:
      status === "Done"
        ? task.status === "Done"
          ? task.completedBy
          : actor
        : undefined,
  };
}
