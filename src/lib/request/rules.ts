// Validation for the scan-report request. Every limit comes from
// request.rules in case.json; nothing here hard-codes one.

import { rules, type HelpRules, type UploadRules } from '../case';

export interface FileLike {
  name: string;
  size: number;
}

export type Errors<Field extends string> = Partial<Record<Field, string>>;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  const mb = bytes / (1024 * 1024);
  return `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB`;
}

/** "PDF, JPG or PNG" from the accepted extensions, with .jpeg folded into JPG. */
export function describeAccepted(upload: UploadRules = rules.upload): string {
  const names = [
    ...new Set(
      upload.accepted_extensions.map((ext) =>
        ext.replace('.', '').toUpperCase().replace('JPEG', 'JPG'),
      ),
    ),
  ];
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
}

export function hasAcceptedExtension(name: string, upload: UploadRules = rules.upload): boolean {
  const lower = name.toLowerCase();
  return upload.accepted_extensions.some((ext) => lower.endsWith(ext.toLowerCase()));
}

/** Checks extension and size only. The file's content is never read. */
export function validateFile(
  file: FileLike | null,
  upload: UploadRules = rules.upload,
): string | null {
  if (!file) return 'Choose your report to continue.';
  if (!hasAcceptedExtension(file.name, upload)) {
    return `That file type isn't supported. Use a ${describeAccepted(upload)}.`;
  }
  if (file.size === 0) return 'That file is empty. Choose a different one.';
  if (file.size > upload.max_file_bytes) {
    return `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(upload.max_file_bytes)}.`;
  }
  return null;
}

export function validateNote(note: string, max: number): string | null {
  if (note.length <= max) return null;
  return `Your note is ${note.length - max} characters over the ${max.toLocaleString('en-GB')} limit.`;
}

export function validateUpload(
  input: { file: FileLike | null; note: string },
  upload: UploadRules = rules.upload,
): Errors<'file' | 'note'> {
  const errors: Errors<'file' | 'note'> = {};
  const file = validateFile(input.file, upload);
  if (file) errors.file = file;
  const note = validateNote(input.note, upload.max_note_characters);
  if (note) errors.note = note;
  return errors;
}

export function validateHelp(
  input: { organization: string; contact: string; note: string },
  help: HelpRules = rules.help,
): Errors<'organization' | 'contact' | 'note'> {
  const errors: Errors<'organization' | 'contact' | 'note'> = {};
  // The rules ask for nonblank text only, so there's no email or phone parsing.
  if (!input.organization.trim()) {
    errors.organization = 'Tell us which hospital or clinic holds the report.';
  }
  if (!input.contact.trim()) {
    errors.contact = 'Add an email address or phone number for them.';
  }
  const note = validateNote(input.note, help.max_note_characters);
  if (note) errors.note = note;
  return errors;
}

export const isValid = (errors: Errors<string>): boolean => Object.keys(errors).length === 0;
