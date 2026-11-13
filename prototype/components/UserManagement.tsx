"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  ChevronRight,
  Mail,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  nmuRoles,
  type AccessLevel,
  type OrganizationType,
  type Store,
  type User,
} from "@/lib/model";
import {
  managedUsers,
  rolesFor,
  saveUser,
  setUserActive,
  type UserInput,
} from "@/lib/users";

export default function UserManagement({
  store,
  currentUser,
  onChange,
}: {
  store: Store;
  currentUser: User;
  onChange: (next: Store, message: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [query, setQuery] = useState("");
  const [access, setAccess] = useState("all");
  const [organization, setOrganization] = useState("all");
  const [status, setStatus] = useState("active");
  const list = managedUsers(store);
  const visible = useMemo(
    () =>
      list.filter((user) => {
        const matchesQuery = `${user.name} ${user.email} ${user.role} ${user.organizationName}`
          .toLowerCase()
          .includes(query.trim().toLowerCase());
        return (
          matchesQuery &&
          (access === "all" || user.access === access) &&
          (organization === "all" ||
            user.organizationType === organization) &&
          (status === "all" ||
            (status === "active" ? user.active : !user.active))
        );
      }),
    [access, list, organization, query, status],
  );
  const editing =
    editingId && editingId !== "new"
      ? list.find((user) => user.id === editingId)
      : undefined;

  return (
    <>
      <section className="permission-overview" aria-label="Permission levels">
        <div>
          <span className="permission-icon admin-access">
            <ShieldCheck size={20} />
          </span>
          <div>
            <strong>Administrator</strong>
            <p>
              Manage projects, assignments, dates, history, users, and
              templates.
            </p>
          </div>
        </div>
        <div>
          <span className="permission-icon collaborator-access">
            <Users size={20} />
          </span>
          <div>
            <strong>Task Collaborator</strong>
            <p>
              View assigned work and project context, add notes, and update
              task status.
            </p>
          </div>
        </div>
      </section>

      <section className="panel people-panel">
        <div className="people-toolbar">
          <label className="search people-search">
            <Search size={16} />
            <input
              aria-label="Search collaborators"
              placeholder="Search name, email, role, or organization…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label>
            <span>Organization</span>
            <select
              value={organization}
              onChange={(event) => setOrganization(event.target.value)}
            >
              <option value="all">All</option>
              <option value="NMU">NMU</option>
              <option value="External">External</option>
            </select>
          </label>
          <label>
            <span>Permission</span>
            <select
              value={access}
              onChange={(event) => setAccess(event.target.value)}
            >
              <option value="all">All</option>
              <option value="Administrator">Administrator</option>
              <option value="Task Collaborator">Task Collaborator</option>
            </select>
          </label>
          <label>
            <span>Status</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="all">All</option>
            </select>
          </label>
          <button className="primary" onClick={() => setEditingId("new")}>
            <UserPlus size={17} /> Add collaborator
          </button>
        </div>
        <div className="people-result-count">
          {visible.length} of {list.length} collaborators
        </div>
        <div className="table-scroll">
          <table className="people-table">
            <thead>
              <tr>
                <th>Collaborator</th>
                <th>Organization</th>
                <th>Role</th>
                <th>Permission</th>
                <th>Project access</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((user) => (
                <tr
                  key={user.id}
                  className="person-row"
                  role="button"
                  tabIndex={0}
                  onClick={() => setEditingId(user.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setEditingId(user.id);
                    }
                  }}
                >
                  <td>
                    <div className="contact-cell">
                      <span className={`avatar ${user.id}`}>{user.initials}</span>
                      <span>
                        <strong>{user.name}</strong>
                        <small>
                          <Mail size={11} /> {user.email}
                        </small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <strong>{user.organizationName}</strong>
                    <small>{user.organizationType}</small>
                  </td>
                  <td>{user.role}</td>
                  <td>
                    <span
                      className={
                        user.access === "Administrator"
                          ? "access-pill administrator"
                          : "access-pill collaborator"
                      }
                    >
                      {user.access}
                    </span>
                  </td>
                  <td>
                    {user.projectAccess === "all"
                      ? "All projects"
                      : `${user.projectAccess.length} selected`}
                  </td>
                  <td>
                    <span className={user.active ? "user-active" : "user-inactive"}>
                      {user.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <ChevronRight size={17} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && (
          <div className="empty">
            <Users />
            <h3>No collaborators match</h3>
            <p>Clear or adjust the search and filters.</p>
          </div>
        )}
      </section>

      {editingId && (
        <UserDialog
          key={editingId}
          store={store}
          user={editing}
          currentUser={currentUser}
          onClose={() => setEditingId(null)}
          onSave={(input) => {
            const next = saveUser(store, input, editing?.id);
            onChange(next, editing ? "Collaborator updated" : "Collaborator added");
            setEditingId(null);
          }}
          onSetActive={(active) => {
            if (!editing) return;
            const next = setUserActive(
              store,
              editing.id,
              active,
              currentUser.id,
            );
            onChange(next, active ? "Collaborator reactivated" : "Collaborator deactivated");
            setEditingId(null);
          }}
        />
      )}
    </>
  );
}

function UserDialog({
  store,
  user,
  currentUser,
  onClose,
  onSave,
  onSetActive,
}: {
  store: Store;
  user?: User;
  currentUser: User;
  onClose: () => void;
  onSave: (input: UserInput) => void;
  onSetActive: (active: boolean) => void;
}) {
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [access, setAccess] = useState<AccessLevel>(
    user?.access || "Task Collaborator",
  );
  const [organizationType, setOrganizationType] = useState<OrganizationType>(
    user?.organizationType || "NMU",
  );
  const [organizationName, setOrganizationName] = useState(
    user?.organizationName || "NMU",
  );
  const initialRole = user?.role || "Program Assistant";
  const knownRoles = rolesFor(store);
  const [role, setRole] = useState(initialRole);
  const [customRole, setCustomRole] = useState("");
  const [accessMode, setAccessMode] = useState<"all" | "selected">(
    !user || user.projectAccess === "all" ? "all" : "selected",
  );
  const [selectedPrograms, setSelectedPrograms] = useState<string[]>(
    user?.projectAccess === "all" ? [] : user?.projectAccess || [],
  );
  const [error, setError] = useState("");
  const roleOptions =
    organizationType === "NMU" ? [...nmuRoles] : knownRoles;
  const finalRole = role === "__custom" ? customRole : role;

  return (
    <div className="overlay" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal user-modal" role="dialog" aria-modal="true" aria-labelledby="user-dialog-title">
        <div className="modal-header">
          <div>
            <div className="eyebrow">USER ACCESS</div>
            <h2 id="user-dialog-title">
              {user ? `Edit ${user.name}` : "Add collaborator"}
            </h2>
            <p>Role describes their work. Permission controls what they can do.</p>
          </div>
          <button autoFocus className="icon-button" aria-label="Close collaborator" onClick={onClose}>
            <X />
          </button>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            try {
              onSave({
                name,
                email,
                role: finalRole,
                access,
                organizationType,
                organizationName: organizationType === "NMU" ? "NMU" : organizationName,
                projectAccess:
                  access === "Administrator" || accessMode === "all"
                    ? "all"
                    : selectedPrograms,
                active: user?.active ?? true,
              });
            } catch (caught) {
              setError(caught instanceof Error ? caught.message : "Collaborator could not be saved.");
            }
          }}
        >
          <div className="form-body">
            <div className="form-row">
              <label>
                Full name
                <input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
              </label>
              <label>
                Login email
                <input required type="email" maxLength={200} value={email} onChange={(event) => setEmail(event.target.value)} />
              </label>
            </div>
            <div className="form-row">
              <label>
                Organization type
                <select
                  value={organizationType}
                  onChange={(event) => {
                    const next = event.target.value as OrganizationType;
                    setOrganizationType(next);
                    if (next === "NMU") {
                      setOrganizationName("NMU");
                      if (!nmuRoles.includes(role as (typeof nmuRoles)[number]))
                        setRole("Program Assistant");
                    } else if (organizationName === "NMU") {
                      setOrganizationName("");
                    }
                  }}
                >
                  <option value="NMU">NMU</option>
                  <option value="External">External partner</option>
                </select>
              </label>
              <label>
                Organization name
                <input
                  required
                  disabled={organizationType === "NMU"}
                  maxLength={120}
                  value={organizationType === "NMU" ? "NMU" : organizationName}
                  onChange={(event) => setOrganizationName(event.target.value)}
                />
              </label>
            </div>
            <div className="form-row">
              <label>
                Role
                <select value={role} onChange={(event) => setRole(event.target.value)}>
                  {roleOptions.map((option) => <option key={option}>{option}</option>)}
                  {organizationType === "External" && <option value="__custom">Create a custom role…</option>}
                </select>
              </label>
              <label>
                Permission level
                <select value={access} onChange={(event) => setAccess(event.target.value as AccessLevel)}>
                  <option value="Task Collaborator">Task Collaborator</option>
                  <option value="Administrator">Administrator</option>
                </select>
              </label>
            </div>
            {role === "__custom" && (
              <label>
                Custom external role
                <input autoFocus required maxLength={100} value={customRole} onChange={(event) => setCustomRole(event.target.value)} placeholder="e.g. Pool Site Coordinator" />
              </label>
            )}
            <fieldset className="project-access" disabled={access === "Administrator"}>
              <legend>Project access</legend>
              <p>Task assignment remains separate. This controls which project context the collaborator can open.</p>
              <div className="access-options">
                <label>
                  <input type="radio" name="project-scope" checked={access === "Administrator" || accessMode === "all"} onChange={() => setAccessMode("all")} />
                  All projects
                </label>
                <label>
                  <input type="radio" name="project-scope" checked={access !== "Administrator" && accessMode === "selected"} onChange={() => setAccessMode("selected")} />
                  Selected projects
                </label>
              </div>
              {access !== "Administrator" && accessMode === "selected" && (
                <div className="project-checklist">
                  {store.programs.map((program) => (
                    <label key={program.id}>
                      <input
                        type="checkbox"
                        checked={selectedPrograms.includes(program.id)}
                        onChange={(event) => setSelectedPrograms((current) => event.target.checked ? [...current, program.id] : current.filter((id) => id !== program.id))}
                      />
                      <span>{program.name}<small>{program.city}, {program.state}{program.archivedAt ? " · Archived" : ""}</small></span>
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
            {error && <p className="form-error" role="alert">{error}</p>}
          </div>
          <div className="modal-footer user-modal-footer">
            <div>
              {user && (
                <button
                  type="button"
                  className={user.active ? "danger quiet-danger" : "secondary"}
                  disabled={user.id === currentUser.id && user.active}
                  onClick={() => {
                    try {
                      setError("");
                      onSetActive(!user.active);
                    } catch (caught) {
                      setError(caught instanceof Error ? caught.message : "Status could not be changed.");
                    }
                  }}
                >
                  {user.active ? "Deactivate user" : "Reactivate user"}
                </button>
              )}
            </div>
            <div>
              <button type="button" className="secondary" onClick={onClose}>Cancel</button>
              <button className="primary">{user ? "Save changes" : "Add collaborator"}</button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
