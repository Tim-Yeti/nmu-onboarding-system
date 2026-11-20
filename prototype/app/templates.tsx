"use client";

import { useState } from "react";
import { DeleteConfirmation } from "./program-controls";
import { Plus, X, FileStack } from "lucide-react";
import {
  taskDescriptions,
  nmuRoles,
  type Profile,
  type ProgramType,
  type Step,
  type User,
} from "@/lib/model";
import { duplicateTemplate, removeTemplateStep } from "@/lib/member2";

export default function Templates({
  templates,
  users,
  customRoles,
  onSave,
  onDelete,
}: {
  templates: Profile[];
  users: User[];
  customRoles: string[];
  onSave: (template: Profile) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState<Profile | null>(null);
  const [deleting, setDeleting] = useState<Profile | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [newExternalRoles, setNewExternalRoles] = useState<Record<string,string>>({});
  const externalRoleOptions = [...new Set([
    ...customRoles,
    ...users.filter(user=>user.organizationType==="External").map(user=>user.role),
    ...templates.flatMap(template=>template.steps.filter(step=>step.roleType==="External").map(step=>step.role)),
    ...(draft?.steps.filter(step=>step.roleType==="External").map(step=>step.role) ?? []),
  ].filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const [error, setError] = useState("");
  function open(template: Profile) {
    setError("");
    setExpanded([]);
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
    <section className="panel member2-templates">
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
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Templates table">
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
      {!templates.length && (
        <div className="empty">
          <h3>No templates yet</h3>
          <p>Create a template to generate tasks for a new program.</p>
        </div>
      )}
      {draft && (
        <div className="overlay">
          <section
            className="modal wide member2-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="template-title"
          >
            <div className="modal-header">
              <h2 id="template-title"><FileStack size={22} aria-hidden="true" />Template editor</h2>
              <button
                className="icon-button"
                aria-label="Close template"
                onClick={() => setDraft(null)}
              >
                <X />
              </button>
            </div>
            <form
              onInvalidCapture={(event) => {
                const section = (event.target as HTMLElement).closest(
                  "details",
                );
                if (section) section.open = true;
              }}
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
                  <details
                    className="template-step"
                    key={step.id}
                    open={expanded.includes(step.id)}
                    onToggle={(event) => {
                      const isOpen = event.currentTarget.open;
                      setExpanded((current) =>
                        isOpen
                          ? current.includes(step.id)
                            ? current
                            : [...current, step.id]
                          : current.filter((id) => id !== step.id),
                      );
                    }}
                  >
                    <summary>
                      {step.name.trim() || `Untitled task ${index + 1}`}
                    </summary>
                    <div className="template-step-content">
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
                            value={newExternalRoles[step.id] !== undefined ? "__new_external" : step.role}
                            onChange={(e) => e.target.value === "__new_external"
                              ? setNewExternalRoles(current=>({...current,[step.id]:""}))
                              : updateStep(step.id, { role: e.target.value, roleType: externalRoleOptions.includes(e.target.value) ? "External" : "NMU" })}
                          >
                            <option value="">Unassigned</option>
                            <optgroup label="NMU staff roles">
                              {nmuRoles.map((role) => <option key={role} value={role}>{role}</option>)}
                            </optgroup>
                            <optgroup label="External role placeholders">
                              {externalRoleOptions.map(role=><option key={role} value={role}>{role}</option>)}
                            </optgroup>
                            {step.role && !nmuRoles.includes(step.role as typeof nmuRoles[number]) && !externalRoleOptions.includes(step.role) && <option value={step.role}>{step.role} (existing role)</option>}
                            <option value="__new_external">Add external role…</option>
                          </select>
                          {newExternalRoles[step.id] !== undefined && <input aria-label="New external role" placeholder="e.g. Photographer" maxLength={100} value={newExternalRoles[step.id]} onChange={(e)=>setNewExternalRoles(current=>({...current,[step.id]:e.target.value}))} onBlur={()=>{const role=newExternalRoles[step.id]?.trim();if(role){updateStep(step.id,{role,roleType:"External"});setNewExternalRoles(current=>{const next={...current};delete next[step.id];return next})}}} />}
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
                    </div>
                  </details>
                ))}
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    const id = crypto.randomUUID();
                    setDraft({
                      ...draft,
                      steps: [
                        ...draft.steps,
                        {
                          id,
                          name: "",
                          role: "",
                          offset: 0,
                          phase: "Before program",
                        },
                      ],
                    });
                    setExpanded((current) => [...current, id]);
                  }}
                >
                  <Plus size={16} /> Add template task
                </button>
                {error && <p role="alert">{error}</p>}
                {templates.some((template) => template.id === draft.id) && (
                  <div className="member2-delete-section">
                    <button
                      type="button"
                      className="danger member2-template-delete"
                      onClick={() => setDeleting(draft)}
                    >
                      Delete template
                    </button>
                  </div>
                )}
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
      {deleting && (
        <DeleteConfirmation
          title={`Delete template “${deleting.name}”?`}
          description="This removes the template from program creation. Existing programs keep their tasks."
          action="Delete template"
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            onDelete(deleting.id);
            setDraft(null);
            setDeleting(null);
          }}
        />
      )}
    </section>
  );
}
