import { Search } from "lucide-react";

import s from "./manage.module.css";

/** The search field at the top of a list. */
export function SearchBox({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** What is searched, for screen readers. */
  label: string;
}) {
  return (
    <span className={s.search}>
      <Search size={17} strokeWidth={1.9} aria-hidden />
      <input
        maxLength={100}
        className="mc-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
      />
    </span>
  );
}
