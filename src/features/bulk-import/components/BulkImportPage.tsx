"use client";

import { Upload } from "lucide-react";
import { useState } from "react";

import { Card } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useImportTemplates } from "../hooks";
import { FEATURE_OFF_TEXT, FEATURE_OFF_TITLE, isFeatureOff } from "../words";
import { ImportsList } from "./ImportsList";
import { JobPanel } from "./JobPanel";
import { UploadPanel } from "./UploadPanel";

/** Staff and patients onboarded from a CSV file: checked first, run only when clean. Hospital administrators only. */
export function BulkImportPage({ zone }: { zone: string | null }) {
  const templates = useImportTemplates();
  const [selected, setSelected] = useState<string | null>(null);

  if (templates.isPending)
    return (
      <div className="grid gap-2">
        <RowSkeleton count={3} />
      </div>
    );
  if (templates.isError && isFeatureOff(templates.error)) {
    return (
      <Card>
        <EmptyState
          icon={<Upload size={20} strokeWidth={1.9} aria-hidden />}
          title={FEATURE_OFF_TITLE}
          text={FEATURE_OFF_TEXT}
        />
      </Card>
    );
  }
  return (
    <div style={{ display: "grid", gap: 16 }}>
      {templates.isError && (
        <p className="mc-alert mc-alert-error" role="alert">
          {templates.error instanceof Error
            ? templates.error.message
            : "Could not load the templates."}
        </p>
      )}
      <UploadPanel
        templates={templates.data}
        onUploaded={(job) => setSelected(job.id)}
      />
      {selected && (
        <JobPanel
          key={selected}
          id={selected}
          zone={zone}
          onClose={() => setSelected(null)}
        />
      )}
      <ImportsList zone={zone} selectedId={selected} onSelect={setSelected} />
    </div>
  );
}
