"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { keepName, keepPhone } from "@/shared/lib/validation";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import {
  useContacts,
  useCreateContact,
  useDeleteContact,
  useUpdateContact,
} from "../hooks";
import type { EmergencyContact } from "../types";
import {
  MAX_CONTACTS,
  buildContact,
  canAddContact,
  canRemoveContact,
  contactChanges,
  contactFormFrom,
  contactProblems,
  emptyContact,
  type ContactForm,
} from "../words";

function ContactModal({
  patientId,
  contact,
  isOnlyOne,
  onClose,
  onDone,
}: {
  patientId: string;
  /** null = a new contact. */
  contact: EmergencyContact | null;
  isOnlyOne: boolean;
  onClose: () => void;
  onDone: (text: string) => void;
}) {
  const create = useCreateContact(patientId);
  const update = useUpdateContact(patientId);
  const [f, setF] = useState<ContactForm>(() =>
    contact ? contactFormFrom(contact) : emptyContact()
  );
  const [problems, setProblems] = useState<Record<string, string | null>>({});
  const [refused, setRefused] = useState<string[]>([]);
  const pending = create.isPending || update.isPending;
  const set = (patch: Partial<ContactForm>) =>
    setF((p) => ({ ...p, ...patch }));

  const submit = () => {
    setRefused([]);
    const found = contactProblems(f);
    setProblems(found);
    if (Object.keys(found).length > 0) return;
    const fail = (e: unknown) =>
      setRefused(refusalMessages(e, "Could not save the contact."));
    if (!contact) {
      create.mutate(buildContact(f), {
        onSuccess: () => onDone("The contact was added."),
        onError: fail,
      });
      return;
    }
    const changes = contactChanges(f, contact);
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    update.mutate(
      { id: contact.id, changes },
      { onSuccess: () => onDone("The contact was saved."), onError: fail }
    );
  };

  const field = (
    id: string,
    label: string,
    key: keyof Omit<ContactForm, "primary">,
    opts: {
      required?: boolean;
      keep?: (v: string) => string;
      type?: string;
    } = {}
  ) => (
    <div>
      <label className="mc-label" htmlFor={id}>
        {label} {opts.required && <span className="mc-req">*</span>}
      </label>
      <input
        id={id}
        className="mc-input"
        type={opts.type ?? "text"}
        value={f[key]}
        onChange={(e) =>
          set({ [key]: opts.keep ? opts.keep(e.target.value) : e.target.value })
        }
        aria-invalid={Boolean(problems[key])}
      />
      {problems[key] && (
        <p className="mc-hint" style={{ color: "var(--c-danger, #b42318)" }}>
          {problems[key]}
        </p>
      )}
    </div>
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={contact ? "Change a contact" : "Add a contact"}
      subtitle="Who to call when she cannot be reached. Family alert emails go only to contacts with an email, and only with her family-alerts consent."
    >
      <div className="mc-grid-even">
        {field("ec-name", "Name", "name", { required: true, keep: keepName })}
        {field("ec-relation", "Relation", "relation", {
          required: true,
          keep: keepName,
        })}
        {field("ec-phone", "Phone number", "phone", {
          required: true,
          keep: keepPhone,
        })}
        {field("ec-email", "Email", "email", { type: "email" })}
      </div>
      <label className="mc-check" style={{ marginTop: 12 }}>
        <input
          type="checkbox"
          checked={f.primary}
          disabled={Boolean(contact?.is_primary) || isOnlyOne}
          onChange={(e) => set({ primary: e.target.checked })}
        />
        The first person to call
      </label>
      {(contact?.is_primary || isOnlyOne) && (
        <p className="mc-hint">
          {contact?.is_primary
            ? "To change who is first, mark another contact as the first person to call."
            : "Her first contact is always the first person to call."}
        </p>
      )}
      {refused.length > 0 && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {refused.map((m) => (
            <div key={m}>{m}</div>
          ))}
        </div>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 16,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn-dark"
          disabled={pending}
          onClick={submit}
        >
          {pending ? "Saving…" : "Save the contact"}
        </button>
      </div>
    </Modal>
  );
}

function RemoveModal({
  patientId,
  contact,
  onClose,
  onDone,
}: {
  patientId: string;
  contact: EmergencyContact;
  onClose: () => void;
  onDone: (text: string) => void;
}) {
  const remove = useDeleteContact(patientId);
  const [refused, setRefused] = useState<string[]>([]);
  return (
    <Modal
      open
      onClose={onClose}
      title="Remove this contact?"
      subtitle={`${contact.name}, ${contact.relation}`}
    >
      <p className="mc-meta" style={{ marginTop: 0 }}>
        The contact stops being called and is taken off her record.{" "}
        {contact.is_primary
          ? "The next contact becomes the first person to call."
          : ""}
      </p>
      {refused.length > 0 && (
        <div className="mc-alert mc-alert-error" role="alert">
          {refused.map((m) => (
            <div key={m}>{m}</div>
          ))}
        </div>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 16,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Keep the contact
        </button>
        <button
          type="button"
          className="mc-btn-danger"
          disabled={remove.isPending}
          onClick={() => {
            setRefused([]);
            remove.mutate(contact.id, {
              onSuccess: () => onDone("The contact was removed."),
              onError: (e) =>
                setRefused(refusalMessages(e, "Could not remove the contact.")),
            });
          }}
        >
          {remove.isPending ? "Removing…" : "Remove the contact"}
        </button>
      </div>
    </Modal>
  );
}

/** Her emergency contacts, first person to call first. Up to five; the last one cannot be removed. */
export function ContactsPanel({
  patientId,
  canEdit,
}: {
  patientId: string;
  canEdit: boolean;
}) {
  const q = useContacts(patientId);
  const update = useUpdateContact(patientId);
  const [editing, setEditing] = useState<EmergencyContact | "new" | null>(null);
  const [removing, setRemoving] = useState<EmergencyContact | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const contacts = q.data?.results ?? [];

  const makePrimary = (c: EmergencyContact) => {
    setRefused([]);
    update.mutate(
      { id: c.id, changes: { is_primary: true } },
      {
        onSuccess: () =>
          setNotice(`${c.name} is now the first person to call.`),
        onError: (e) =>
          setRefused(refusalMessages(e, "Could not change who is first.")),
      }
    );
  };

  return (
    <>
      {notice && (
        <p
          className="mc-alert mc-alert-success"
          role="status"
          style={{ marginBottom: 14 }}
        >
          {notice}
        </p>
      )}
      {refused.length > 0 && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginBottom: 14 }}
        >
          {refused.map((m) => (
            <div key={m}>{m}</div>
          ))}
        </div>
      )}
      <Card style={{ marginTop: 18 }}>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Emergency contacts</h2>
            <p className="mc-card-sub">
              The first person to call is listed first. Up to {MAX_CONTACTS}{" "}
              contacts.
            </p>
          </div>
          {canEdit && (
            <button
              type="button"
              className="mc-btn"
              disabled={!canAddContact(contacts)}
              onClick={() => setEditing("new")}
            >
              Add a contact
            </button>
          )}
        </CardHeader>
        <CardBody>
          {q.isPending ? (
            <RowSkeleton count={2} />
          ) : q.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {q.error instanceof Error
                ? q.error.message
                : "Could not load her contacts."}
            </p>
          ) : contacts.length === 0 ? (
            <EmptyState
              title="No emergency contacts"
              text="Nobody is on her record to call in an emergency."
            />
          ) : (
            <div className="mc-rows">
              {contacts.map((c) => (
                <article
                  key={c.id}
                  className="mc-row"
                  aria-label={`Contact ${c.name}`}
                >
                  <div className="mc-main">
                    <div className="mc-title">
                      {c.name}{" "}
                      {c.is_primary && (
                        <span className="mc-badge mc-badge-info">
                          First to call
                        </span>
                      )}
                    </div>
                    <div className="mc-meta">
                      {c.relation} · {c.phone}
                      {c.email ? ` · ${c.email}` : ""}
                    </div>
                  </div>
                  {canEdit && (
                    <div className="mc-actions">
                      {!c.is_primary && (
                        <button
                          type="button"
                          className="mc-btn-ghost mc-btn-sm"
                          disabled={update.isPending}
                          onClick={() => makePrimary(c)}
                        >
                          Make first to call
                        </button>
                      )}
                      <button
                        type="button"
                        className="mc-btn-ghost mc-btn-sm"
                        onClick={() => setEditing(c)}
                      >
                        Change
                      </button>
                      {canRemoveContact(contacts) && (
                        <button
                          type="button"
                          className="mc-btn-ghost mc-btn-sm"
                          onClick={() => setRemoving(c)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
          {!canAddContact(contacts) && (
            <p className="mc-hint">
              She has {MAX_CONTACTS} contacts, the most a record can hold.
              Remove one to add another.
            </p>
          )}
        </CardBody>
      </Card>
      {editing && (
        <ContactModal
          patientId={patientId}
          contact={editing === "new" ? null : editing}
          isOnlyOne={
            editing === "new" ? contacts.length === 0 : contacts.length === 1
          }
          onClose={() => setEditing(null)}
          onDone={(t) => {
            setEditing(null);
            setNotice(t);
          }}
        />
      )}
      {removing && (
        <RemoveModal
          patientId={patientId}
          contact={removing}
          onClose={() => setRemoving(null)}
          onDone={(t) => {
            setRemoving(null);
            setNotice(t);
          }}
        />
      )}
    </>
  );
}
