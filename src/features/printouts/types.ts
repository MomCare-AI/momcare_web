export type PrintoutKind = "antenatal_card" | "discharge_summary";
export type PrintoutStatus =
  "queued" | "running" | "ready" | "failed" | "expired";

export interface PrintoutDownload {
  /** A short-lived signed link. */
  url: string;
  /** Seconds the link stays valid. */
  expires_in: number;
  mime_type: string;
  filename: string;
}

export interface Printout {
  id: string;
  kind: PrintoutKind;
  pregnancy_id: string;
  status: PrintoutStatus;
  error: string;
  created_at: string;
  finished_at: string | null;
  /** When the file itself is removed. */
  expires_at: string | null;
  filename: string;
  /** Present only while the file exists: a fresh link is minted each time the printout is read. */
  download: PrintoutDownload | null;
  language: string;
}
