// File: hms-frontend/src/pages/AdminPage.tsx
import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminTabs } from "@/components/shared/AdminTabs";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { describeApiError } from "@/lib/errors";
import { listUsers, listRoles, createUser, updateUser, resetUserPassword, type UserRow } from "@/api/admin";

/**
 * Users: create accounts and assign one or more roles - a role is what
 * grants access to a module (e.g. Receptionist can register patients and
 * book appointments). Roles are fetched from the backend rather than
 * hardcoded here, since new modules will keep adding new roles over time,
 * and a user can hold more than one (e.g. Receptionist + a future Billing role).
 *
 * Edit and Reset Password (per explicit user request) reuse this same form -
 * editingId set means Edit mode, which hides Username/Temporary Password
 * (not editable here) and instead shows Email. Reset Password is a separate
 * small modal. The backend blocks editing/resetting a Super Admin account
 * unless the acting admin is also a Super Admin.
 */
export function AdminPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [designation, setDesignation] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const [nameSearchInput, setNameSearchInput] = useState("");
  const [nameSearch, setNameSearch] = useState("");

  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);

  // Debounce search-by-name - same 400ms pattern used elsewhere in this app.
  useEffect(() => {
    const t = setTimeout(() => setNameSearch(nameSearchInput.trim()), 400);
    return () => clearTimeout(t);
  }, [nameSearchInput]);

  const { data: users, isLoading, isError } = useQuery({
    queryKey: ["admin", "users", nameSearch],
    queryFn: () => listUsers(nameSearch || undefined),
  });
  const { data: roles } = useQuery({ queryKey: ["admin", "roles"], queryFn: listRoles });

  function resetForm() {
    setUsername("");
    setEmail("");
    setPassword("");
    setFullName("");
    setDesignation("");
    setSelectedRoles([]);
    setFormError(null);
  }

  function startCreate() {
    setEditingId(null);
    resetForm();
    setShowForm(true);
  }

  function startEdit(user: UserRow) {
    setEditingId(user.id);
    setUsername(user.username);
    setEmail(user.email ?? "");
    setPassword("");
    setFullName(user.fullName);
    setDesignation(user.designation ?? "");
    setSelectedRoles(user.roles);
    setFormError(null);
    setShowForm(true);
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      editingId
        ? updateUser(editingId, { fullName, email: email || undefined, designation, roles: selectedRoles })
        : createUser({ username, email: email || undefined, password, fullName, designation, roles: selectedRoles }),
    onSuccess: () => {
      resetForm();
      setEditingId(null);
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (error) => setFormError(describeApiError(error, editingId ? "Couldn't save the user." : "Couldn't create the user.")),
  });

  const resetMutation = useMutation({
    mutationFn: () => resetUserPassword(resetTarget!.id, resetPassword),
    onSuccess: () => {
      setResetTarget(null);
      setResetPassword("");
      setResetError(null);
    },
    onError: (error) => setResetError(describeApiError(error, "Couldn't reset the password.")),
  });

  function toggleRole(name: string) {
    setSelectedRoles((r) => (r.includes(name) ? r.filter((x) => x !== name) : [...r, name]));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!editingId && !username.trim()) return setFormError("Username is required");
    if (!fullName.trim()) return setFormError("Name is required");
    if (!designation.trim()) return setFormError("Designation is required");
    if (!editingId && password.length < 8) return setFormError("Temporary password must be at least 8 characters");
    if (selectedRoles.length === 0) return setFormError("Select at least one role");
    saveMutation.mutate();
  }

  function openReset(user: UserRow) {
    setResetTarget(user);
    setResetPassword("");
    setResetError(null);
  }

  function handleResetSubmit(e: FormEvent) {
    e.preventDefault();
    setResetError(null);
    if (resetPassword.length < 8) return setResetError("New password must be at least 8 characters");
    resetMutation.mutate();
  }

  const columns: ColumnDef<UserRow>[] = [
    { key: "id", header: "Id", render: (r) => r.userNumber },
    { key: "fullName", header: "Name", render: (r) => r.fullName },
    { key: "designation", header: "Designation", render: (r) => r.designation || "" },
    { key: "username", header: "Username", render: (r) => r.username },
    {
      key: "roles",
      header: "Roles",
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.roles.map((name) => <Badge key={name} tone="blue">{name}</Badge>)}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <Badge tone={r.status === "active" ? "green" : "amber"}>{r.status}</Badge>,
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex gap-3">
          <button type="button" onClick={() => startEdit(r)} className="text-xs font-medium text-brand-600 hover:underline">
            Edit
          </button>
          <button type="button" onClick={() => openReset(r)} className="text-xs font-medium text-brand-600 hover:underline">
            Reset Password
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminTabs />
      <PageHeader
        title="Users"
        subtitle="Create users and assign roles - a role is what grants access to a module (e.g. Receptionist can register patients and book appointments). A user can hold more than one role."
        action={
          <Button onClick={showForm && !editingId ? () => setShowForm(false) : startCreate}>
            {showForm && !editingId ? "Cancel" : "New User"}
          </Button>
        }
      />

      <div className="mb-4 max-w-sm">
        <Label>Search by Name</Label>
        <Input value={nameSearchInput} onChange={(e) => setNameSearchInput(e.target.value)} placeholder="Search users by name" />
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardContent className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-500">{editingId ? "Edit User" : "New User"}</h3>
              {editingId && (
                <Button type="button" variant="outline" size="sm" onClick={() => { setShowForm(false); setEditingId(null); }}>
                  Cancel
                </Button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="fullName">Name <span className="text-red-500">*</span></Label>
                <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="designation">Designation <span className="text-red-500">*</span></Label>
                <Input id="designation" value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="e.g. Receptionist" />
              </div>
              {!editingId && (
                <div>
                  <Label htmlFor="username">Username <span className="text-red-500">*</span></Label>
                  <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} />
                </div>
              )}
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              {!editingId && (
                <div>
                  <Label htmlFor="password">Temporary password <span className="text-red-500">*</span></Label>
                  <Input id="password" type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="min. 8 characters" />
                </div>
              )}
              <div className={editingId ? "sm:col-span-2" : undefined}>
                <Label>Roles <span className="text-red-500">*</span></Label>
                <div className="mt-1 space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  {!roles && <p className="text-sm text-slate-400">Loading roles…</p>}
                  {roles?.length === 0 && <p className="text-sm text-slate-400">No roles configured yet.</p>}
                  {roles?.map((role) => (
                    <label key={role.id} className="flex items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={selectedRoles.includes(role.name)}
                        onChange={() => toggleRole(role.name)}
                      />
                      <span>
                        <span className="font-medium">{role.name}</span>
                        {role.description && <span className="block text-xs text-slate-400">{role.description}</span>}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                {formError && <p className="mb-2 text-sm text-red-600">{formError}</p>}
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? "Saving…" : editingId ? "Save Changes" : "New User"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <DataTable
        columns={columns}
        rows={users ?? []}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        isError={isError}
        emptyTitle="No users listed yet"
        emptyDescription="Create the first user with New User above. Their role(s) control which modules they can use (e.g. Receptionist can register patients)."
      />

      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setResetTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-1 text-lg font-semibold">Reset Password</h3>
            <p className="mb-4 text-sm text-slate-500">{resetTarget.fullName} ({resetTarget.username})</p>
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <Label htmlFor="resetPassword">New Password <span className="text-red-500">*</span></Label>
                <Input
                  id="resetPassword"
                  type="text"
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  placeholder="min. 8 characters"
                  autoFocus
                />
              </div>
              {resetError && <p className="text-sm text-red-600">{resetError}</p>}
              <div className="flex gap-2">
                <Button type="submit" disabled={resetMutation.isPending}>
                  {resetMutation.isPending ? "Resetting…" : "Reset Password"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setResetTarget(null)}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
