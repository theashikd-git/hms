import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "./PageHeader";
import { DataTable, type ColumnDef } from "./DataTable";
import { describeApiError } from "@/lib/errors";

export type FieldType = "text" | "number" | "date" | "time" | "textarea" | "select";

export interface FieldConfig {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  helpText?: string;
}

interface CrudModulePageProps<T> {
  title: string;
  subtitle: string;
  queryKey: string[];
  listFn: () => Promise<T[]>;
  createFn?: (values: Record<string, string>) => Promise<unknown>;
  createLabel?: string;
  fields?: FieldConfig[];
  columns: ColumnDef<T>[];
  rowKey: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * Config-driven list + create-form page shared by every module. A module
 * page is just this component plus its API functions and field/column
 * config - keeps all 11 modules visually and behaviourally consistent.
 * When createFn/listFn hit an endpoint that isn't built yet, the table and
 * form both fail gracefully (see DataTable) rather than crashing or faking data.
 */
export function CrudModulePage<T>({
  title,
  subtitle,
  queryKey,
  listFn,
  createFn,
  createLabel = "Create",
  fields = [],
  columns,
  rowKey,
  emptyTitle,
  emptyDescription,
}: CrudModulePageProps<T>) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey,
    queryFn: listFn,
  });

  const mutation = useMutation({
    mutationFn: (v: Record<string, string>) => createFn!(v),
    onSuccess: () => {
      setValues({});
      setFormError(null);
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => {
      setFormError(describeApiError(error, "Couldn't reach the backend for this module yet - the form is ready and will work once it's connected."));
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    for (const f of fields) {
      if (f.required && !values[f.name]) {
        setFormError(`${f.label} is required`);
        return;
      }
    }
    mutation.mutate(values);
  }

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        action={
          createFn ? (
            <Button onClick={() => setShowForm((s) => !s)}>{showForm ? "Cancel" : createLabel}</Button>
          ) : undefined
        }
      />

      {showForm && createFn && (
        <Card className="mb-6">
          <CardContent className="p-5">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.name} className={f.type === "textarea" ? "sm:col-span-2" : undefined}>
                  <Label htmlFor={f.name}>
                    {f.label}
                    {f.required && <span className="text-red-500"> *</span>}
                  </Label>
                  {f.type === "textarea" ? (
                    <Textarea
                      id={f.name}
                      placeholder={f.placeholder}
                      value={values[f.name] ?? ""}
                      onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                    />
                  ) : f.type === "select" ? (
                    <Select
                      id={f.name}
                      value={values[f.name] ?? ""}
                      onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                    >
                      <option value="">Select…</option>
                      {f.options?.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input
                      id={f.name}
                      type={f.type}
                      placeholder={f.placeholder}
                      value={values[f.name] ?? ""}
                      onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                    />
                  )}
                  {f.helpText && <p className="mt-1 text-xs text-slate-400">{f.helpText}</p>}
                </div>
              ))}

              <div className="sm:col-span-2">
                {formError && <p className="mb-2 text-sm text-red-600">{formError}</p>}
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? "Saving…" : createLabel}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <DataTable
        columns={columns}
        rows={data ?? []}
        rowKey={rowKey}
        isLoading={isLoading}
        isError={isError}
        emptyTitle={emptyTitle}
        emptyDescription={emptyDescription}
      />
    </div>
  );
}
