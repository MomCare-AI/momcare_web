"use client";

import { useMemo, useState } from "react";
import {
  checkEmail,
  checkPersonName,
  checkPhone,
  keepName,
  keepPhone,
  useFieldChecks,
} from "@/shared/lib/validation";
import { AlertCircle, Contact, Plus } from "lucide-react";

import { usePortal } from "@/app/(portal)/dashboard/portal";
import {
  useCreateSecondaryProvider,
  useSecondaryProviders,
} from "@/features/secondary-providers/hooks/useSecondaryProviders";
import type { SecondaryProviderInput } from "@/features/secondary-providers/types";
import { SortableHeader, type SortDirection } from "@/shared/ui/SortableHeader";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";
import { Panel } from "@/features/reports/components/Panel";
import { Face } from "@/shared/faces/Face";
import { ProviderActionMenu } from "./ProviderActionMenu";
import { SearchBox } from "./SearchBox";
import s from "./manage.module.css";

const EMPTY_FORM: SecondaryProviderInput = {
  name: "",
  email: "",
  phone: "",
  affiliation: "",
};

export function SecondaryProvidersTab() {
  const { isHospitalAdmin, user } = usePortal();
  const canWrite = isHospitalAdmin || user.role_code === "care_manager";

  const providersQuery = useSecondaryProviders();
  const createProvider = useCreateSecondaryProvider();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<SecondaryProviderInput>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: "name"; dir: SortDirection }>({
    key: "name",
    dir: "asc",
  });

  const providers = useMemo(
    () => providersQuery.data?.results ?? [],
    [providersQuery.data]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? providers.filter((p) =>
          [p.name, p.email, p.phone, p.affiliation]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(q)
        )
      : providers;
    const dir = sort.dir === "desc" ? -1 : 1;
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name) * dir);
  }, [providers, search, sort]);

  const checks = useFieldChecks(() => ({
    name: checkPersonName(form.name, "Name"),
    phone: checkPhone(form.phone ?? ""),
    email: checkEmail(form.email ?? "", "Email", { required: false }),
  }));

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const problem = checks.validateAll();
    if (problem) {
      setFormError(problem);
      return;
    }
    try {
      await createProvider.mutateAsync(form);
      setForm(EMPTY_FORM);
      checks.reset();
      setShowForm(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not add this provider."
      );
    }
  };

  return (
    <>
      {providersQuery.isPending && (
        <Loader label="Loading the secondary providers" />
      )}

      {providersQuery.isError && (
        <Panel title="Secondary providers">
          <EmptyState
            icon={<Contact size={20} strokeWidth={1.9} aria-hidden />}
            title="Couldn't load secondary providers"
            text="This is a problem reaching the server, not an empty list. Refresh to try again."
          />
        </Panel>
      )}

      {providersQuery.isSuccess && (
        <Panel
          title="Secondary providers"
          note="Clinicians elsewhere whom a patient can be linked to"
          flush
          controls={
            <>
              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder="Name, email or phone…"
                label="Search secondary providers"
              />
              {canWrite && (
                <button className="mc-btn" onClick={() => setShowForm(true)}>
                  <Plus size={16} strokeWidth={1.9} aria-hidden />
                  Add provider
                </button>
              )}
            </>
          }
        >
          {rows.length === 0 ? (
            <EmptyState
              icon={<Contact size={20} strokeWidth={1.9} aria-hidden />}
              title={
                providers.length === 0
                  ? "No secondary providers yet"
                  : "No providers match"
              }
              text={
                providers.length === 0
                  ? "Nearby clinicians a patient sees when the main hospital isn't reachable will appear here once added."
                  : "Try a different search term."
              }
            />
          ) : (
            <div className="mc-dtable-wrap">
              <table className="mc-dtable" aria-label="Secondary providers">
                <thead>
                  <tr>
                    <SortableHeader
                      label="Name"
                      direction={sort.dir}
                      onClick={() =>
                        setSort((was) => ({
                          key: "name",
                          dir: was.dir === "asc" ? "desc" : "asc",
                        }))
                      }
                    />
                    <th>Affiliation</th>
                    <th>Contact</th>
                    <th>Patients</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((provider) => (
                    <tr key={provider.id}>
                      <td>
                        <div className="mc-who">
                          <Face kind="staff" id={provider.id} size={44} />
                          <span className="mc-dtable-primary">
                            {provider.name}
                          </span>
                        </div>
                      </td>
                      <td>{provider.affiliation || "—"}</td>
                      <td>
                        <span className={s.contact}>
                          <span>{provider.phone || "No phone on file"}</span>
                          <span>{provider.email || "No email on file"}</span>
                        </span>
                      </td>
                      <td className="mc-dtable-primary">
                        {provider.patient_count}
                      </td>
                      <td>
                        {canWrite && <ProviderActionMenu provider={provider} />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {canWrite && (
        <Modal
          open={showForm}
          onClose={() => setShowForm(false)}
          title="Add provider"
          subtitle="A referring clinician a patient can be linked to"
          icon={<Contact size={17} strokeWidth={2} aria-hidden />}
          tinted
        >
          <form onSubmit={submitCreate}>
            <div className="mc-formgrid" style={{ gap: 12, marginBottom: 0 }}>
              <div>
                <label className="mc-label" htmlFor="new-sp-name">
                  Name <span className="mc-req">*</span>
                </label>
                <input
                  maxLength={150}
                  id="new-sp-name"
                  className="mc-input"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: keepName(e.target.value) })
                  }
                  placeholder="Dr. Amina Yousaf"
                  onBlur={() => checks.touch("name")}
                />
                {checks.error("name") && (
                  <span className="mc-field-error" role="alert">
                    {checks.error("name")}
                  </span>
                )}
              </div>
              <div>
                <label className="mc-label" htmlFor="new-sp-affiliation">
                  Affiliation
                </label>
                <input
                  maxLength={200}
                  id="new-sp-affiliation"
                  className="mc-input"
                  value={form.affiliation}
                  onChange={(e) =>
                    setForm({ ...form, affiliation: e.target.value })
                  }
                  placeholder="e.g. Rural Health Centre, Kahuta"
                />
              </div>
              <div>
                <label className="mc-label" htmlFor="new-sp-phone">
                  Phone
                </label>
                <input
                  maxLength={20}
                  id="new-sp-phone"
                  className="mc-input"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: keepPhone(e.target.value) })
                  }
                  placeholder="Optional"
                  onBlur={() => checks.touch("phone")}
                />
                {checks.error("phone") && (
                  <span className="mc-field-error" role="alert">
                    {checks.error("phone")}
                  </span>
                )}
              </div>
              <div>
                <label className="mc-label" htmlFor="new-sp-email">
                  Email
                </label>
                <input
                  id="new-sp-email"
                  className="mc-input"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Optional"
                  onBlur={() => checks.touch("email")}
                />
                {checks.error("email") && (
                  <span className="mc-field-error" role="alert">
                    {checks.error("email")}
                  </span>
                )}
              </div>
            </div>

            {formError && (
              <p className="mc-alert mc-alert-error" style={{ marginTop: 12 }}>
                <AlertCircle size={16} strokeWidth={1.9} aria-hidden />
                {formError}
              </p>
            )}

            <div className="mc-modal-foot">
              <button
                type="button"
                className="mc-btn-ghost"
                onClick={() => setShowForm(false)}
                disabled={createProvider.isPending}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="mc-btn"
                disabled={createProvider.isPending}
              >
                <Plus size={16} strokeWidth={1.9} aria-hidden />
                {createProvider.isPending ? "Adding…" : "Add provider"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
