"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import {
  taskDescriptions,
  users,
  type Profile,
  type ProgramType,
  type Step,
} from "@/lib/model";
import { duplicateTemplate, removeTemplateStep } from "@/lib/member2";

export default function Templates({
  templates,
  onSave,
}: {
  templates: Profile[];
  onSave: (template: Profile) => void;
}) {
  const [draft, setDraft] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  function open(template: Profile) {
    setError("");
    setDraft({
      ...template,
      steps: template.steps.map((step) => ({
        ...step,
        description: step.description ?? taskDescriptions[step.id] ?? "",
      })),
    });
  }
  function updateStep(id: string, change: Partial<Step>) {
    setDraft(
      (current) =>
        current && {
          ...current,
          steps: current.steps.map((step) =>
            step.id === id ? { ...step, ...change } : step,
          ),
        },
    );
  }
  return (
    <section className="panel">
      <div className="toolbar">
        <button
          className="primary"
          onClick={() =>
            open({
              id: crypto.randomUUID(),
              name: "",
              type: "Swim Safely Series",
              steps: [],
            })
          }
        >
          <Plus size={16} /> New template
        </button>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Template</th>
              <th>Tasks</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {templates.map((template) => (
              <tr key={template.id}>
                <td>
                  {template.name}
                  <small>{template.type}</small>
                </td>
                <td>{template.steps.length}</td>
                <td className="template-actions">
                  <button className="secondary" onClick={() => open(template)}>
                    View / edit
                  </button>
                  <button
                    className="secondary"
                    onClick={() =>
                      open(duplicateTemplate(template, crypto.randomUUID()))
                    }
                  >
                    Duplicate
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {draft && (
        <div className="overlay">
          <section
            className="modal wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="template-title"
          >
            <div className="modal-header">
              <h2 id="template-title">Template editor</h2>
              <button
                className="icon-button"
                aria-label="Close template"
                onClick={() => setDraft(null)}
              >
                <X />
              </button>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (
                  !draft.name.trim() ||
                  !draft.steps.length ||
                  draft.steps.some(
                    (step) =>
                      !step.name.trim() || !Number.isInteger(step.offset),
                  )
                ) {
                  setError(
                    "Enter a template name and at least one task. Each task needs a title and a whole-number day offset.",
                  );
                  return;
                }
                onSave({
                  ...draft,
                  name: draft.name.trim(),
                  steps: draft.steps.map((step) => ({
                    ...step,
                    name: step.name.trim(),
                    description: step.description?.trim(),
                  })),
                });
                setDraft(null);
              }}
            >
              <div className="form-body template-editor">
                <label>
                  Template name
                  <input
                    autoFocus
                    required
                    maxLength={100}
                    value={draft.name}
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.target.value })
                    }
                  />
                </label>
                <label>
                  Program type
                  <select
                    value={draft.type}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        type: e.target.value as ProgramType,
                      })
                    }
                  >
                    <option>Swim Safely Series</option>
                    <option>Learn-to-Swim</option>
                  </select>
                </label>
                {draft.steps.map((step, index) => (
                  <fieldset className="template-step" key={step.id}>
                    <legend>Task {index + 1}</legend>
                    <label>
                      Task title
                      <input
                        required
                        maxLength={160}
                        value={step.name}
                        onChange={(e) =>
                          updateStep(step.id, { name: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Description
                      <textarea
                        rows={2}
                        maxLength={4000}
                        value={step.description ?? ""}
                        onChange={(e) =>
                          updateStep(step.id, { description: e.target.value })
                        }
                      />
                    </label>
                    <div className="template-step-fields">
                      <label>
                        Assigned role
                        <select
                          value={step.role}
                          onChange={(e) =>
                            updateStep(step.id, { role: e.target.value })
                          }
                        >
                          <option value="">Unassigned</option>
                          {[...new Set(users.map((user) => user.role))].map(
                            (role) => (
                              <option key={role}>{role}</option>
                            ),
                          )}
                        </select>
                      </label>
                      <label>
                        Day offset
                        <input
                          required
                          type="number"
                          min={-3650}
                          max={3650}
                          step={1}
                          value={Number.isNaN(step.offset) ? "" : step.offset}
                          onChange={(e) =>
                            updateStep(step.id, {
                              offset: e.target.valueAsNumber,
                            })
                          }
                        />
                      </label>
                      <label>
                        Phase
                        <select
                          value={step.phase}
                          onChange={(e) =>
                            updateStep(step.id, { phase: e.target.value })
                          }
                        >
                          {[
                            "Before program",
                            "During program",
                            "After program",
                          ].map((phase) => (
                            <option key={phase}>{phase}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Prerequisite
                        <select
                          value={step.prerequisite ?? ""}
                          onChange={(e) =>
                            updateStep(step.id, {
                              prerequisite: e.target.value || undefined,
                            })
                          }
                        >
                          <option value="">None</option>
                          {draft.steps
                            .filter((candidate) => {
                              const visited = new Set([step.id]);
                              let current: Step | undefined = candidate;
                              while (current) {
                                if (visited.has(current.id)) return false;
                                visited.add(current.id);
                                const prerequisite: string | undefined =
                                  current.prerequisite;
                                current = draft.steps.find(
                                  (item) => item.id === prerequisite,
                                );
                              }
                              return true;
                            })
                            .map((candidate) => (
                              <option key={candidate.id} value={candidate.id}>
                                {candidate.name || "Untitled task"}
                              </option>
                            ))}
                        </select>
                      </label>
                    </div>
                    <button
                      type="button"
                      className="danger"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          steps: removeTemplateStep(draft.steps, step.id),
                        })
                      }
                    >
                      Remove template task
                    </button>
                  </fieldset>
                ))}
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      steps: [
                        ...draft.steps,
                        {
                          id: crypto.randomUUID(),
                          name: "",
                          role: "",
                          offset: 0,
                          phase: "Before program",
                        },
                      ],
                    })
                  }
                >
                  <Plus size={16} /> Add template task
                </button>
                {error && <p role="alert">{error}</p>}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setDraft(null)}
                >
                  Cancel
                </button>
                <button className="primary" type="submit">
                  Save template
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
