import { notFound } from "next/navigation";
import {
  BarChart3,
  FolderKanban,
  MessageSquare,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

interface Section {
  title: string;
  Icon: LucideIcon;
  /** What the section is for — a description, never a promise of figures. */
  summary: string;
}

const SECTIONS: Record<string, Section> = {
  beneficiaries: {
    title: "Beneficiaries",
    Icon: Users,
    summary:
      "The mothers supported through your programs, with the bands they hold. Names and location only — no clinical data.",
  },
  programs: {
    title: "Programs",
    Icon: FolderKanban,
    summary:
      "Create and manage the programs your bands are distributed under, and see who is enrolled in each.",
  },
  reports: {
    title: "Reports",
    Icon: BarChart3,
    summary:
      "Summaries of band distribution and program reach that you can review and share with funders.",
  },
  messages: {
    title: "Messages",
    Icon: MessageSquare,
    summary:
      "Communication between your organisation and the hospitals and mothers you work with.",
  },
  settings: {
    title: "Settings",
    Icon: Settings,
    summary:
      "Your organisation profile, team access and notification preferences.",
  },
};

export default async function NgoSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const entry = SECTIONS[section];
  if (!entry) notFound();
  const { title, Icon, summary } = entry;

  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>

      <div className="mt-6 flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
        <span
          aria-hidden
          className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-700"
        >
          <Icon size={26} strokeWidth={1.8} />
        </span>
        <span className="mt-5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium uppercase tracking-wide text-slate-600">
          Coming soon
        </span>
        <h2 className="mt-3 text-lg font-semibold text-slate-900">
          This section isn&apos;t available yet
        </h2>
        <p className="mt-2 max-w-md text-sm text-slate-500">{summary}</p>
        <p className="mt-4 text-sm text-slate-400">
          Nothing is shown here until it is real.
        </p>
      </div>
    </>
  );
}
