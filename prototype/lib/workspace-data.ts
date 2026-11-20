import {
  initialStore,
  profiles,
  taskDescriptions,
  type Store,
  type Task,
} from "./model.ts";

export interface WorkspaceData {
  load(): Store;
  save(store: Store): void;
}

export function browserWorkspaceData(
  storage: Pick<Storage, "getItem" | "setItem">,
  key: string,
  seed?: Store,
): WorkspaceData {
  return {
    load() {
      const raw = storage.getItem(key);
      if (!raw) return seed ?? initialStore();
      const saved = JSON.parse(raw);
      if (
        saved?.version !== 1 ||
        !Array.isArray(saved.tasks) ||
        !Array.isArray(saved.programs) ||
        !Array.isArray(saved.activity)
      )
        return seed ?? initialStore();

      return {
        ...saved,
        templates: Array.isArray(saved.templates) ? saved.templates : profiles,
        tasks: saved.tasks.map((task: Task) => ({
          ...task,
          status:
            (task.status as string) === "Completed" ? "Done" : task.status,
          description: task.description ?? taskDescriptions[task.stepId],
        })),
      };
    },
    save(store) {
      storage.setItem(key, JSON.stringify(store));
    },
  };
}
