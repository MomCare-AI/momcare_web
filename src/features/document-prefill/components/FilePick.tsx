"use client";

import type { Ref } from "react";
import { FileCheck2, Upload } from "lucide-react";

import s from "./filePick.module.css";

/**
 * Choosing one file: a box to click or drop it on, which then shows the file's
 * name. The real file input lies over the whole box, so the keyboard, a screen
 * reader and dropping a file all work as the browser does them.
 */
export function FilePick({
  id,
  label,
  accept,
  file,
  onFile,
  inputRef,
  disabled,
  required,
  prompt = "Choose a file or drop it here",
}: {
  id: string;
  label: string;
  accept: string;
  /** The file chosen so far, as the page knows it. */
  file: File | null;
  onFile: (file: File | null) => void;
  inputRef?: Ref<HTMLInputElement>;
  disabled?: boolean;
  /** Marks the label with the red star the other fields use. */
  required?: boolean;
  prompt?: string;
}) {
  const Icon = file ? FileCheck2 : Upload;
  return (
    <div className={s.wrap}>
      <label className="mc-label" htmlFor={id}>
        {label}
        {required ? <span className="mc-req"> *</span> : null}
      </label>
      <div className={s.box} data-chosen={file ? "true" : undefined}>
        <span className={s.icon} aria-hidden>
          <Icon size={20} strokeWidth={1.9} />
        </span>
        <span className={s.text}>
          <b>{file ? file.name : prompt}</b>
          {file ? <span>Choose another to replace it</span> : null}
        </span>
        <input
          id={id}
          ref={inputRef}
          type="file"
          accept={accept}
          disabled={disabled}
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        />
      </div>
    </div>
  );
}
