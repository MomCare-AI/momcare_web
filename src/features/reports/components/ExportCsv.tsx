"use client";

import { Download } from "lucide-react";

import { downloadCsv, toCsv, type CsvColumn } from "@/shared/lib/exportCsv";
import { todayInput } from "@/shared/lib/inputDates";
import { TabActions } from "@/shared/ui/TabActions";

/** Today's date as YYYYMMDD, for a filename that sorts and doesn't collide. */
function exportDateStamp(): string {
  return todayInput().replace(/-/g, "");
}

/** Downloads what the open tab shows, from the tab row. */
export function ExportCsv<T>({
  rows,
  columns,
  filename,
}: {
  rows: T[];
  columns: CsvColumn<T>[];
  filename: string;
}) {
  return (
    <TabActions>
      <button
        type="button"
        className="mc-btn-ghost"
        disabled={rows.length === 0}
        onClick={() =>
          downloadCsv(
            `${filename}-${exportDateStamp()}.csv`,
            toCsv(rows, columns)
          )
        }
        style={{ marginLeft: "auto" }}
      >
        <Download size={16} strokeWidth={1.9} aria-hidden />
        Export CSV
      </button>
    </TabActions>
  );
}
