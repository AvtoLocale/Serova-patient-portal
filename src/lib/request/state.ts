// The request as a small state model. These functions are pure: they take a
// state and return the next one, so the rules can be tested without a browser.
//
// Only the request's status and response ever change. Doses, milestones,
// scans and measurements are read-only everywhere in the app.

import { rules } from '../case';
import { isValid, validateHelp, validateUpload, type Errors } from './rules';

export type Path = 'upload' | 'help';
export type Step = 'choose' | 'fill' | 'check';
export type RequestStatus = 'open' | 'awaiting_review' | 'help_requested';

export interface FileMeta {
  name: string;
  size: number;
  type: string;
}

/** Text for both paths is kept side by side, so switching never loses any. */
export interface Draft {
  path: Path | null;
  step: Step;
  /** Metadata for the chosen file. The bytes live in IndexedDB, not here. */
  file: FileMeta | null;
  uploadNote: string;
  organization: string;
  contact: string;
  helpNote: string;
}

export type Submission =
  | { path: 'upload'; submittedOn: string; file: FileMeta; note: string }
  | { path: 'help'; submittedOn: string; organization: string; contact: string; note: string };

export interface RequestState {
  version: 1;
  status: RequestStatus;
  draft: Draft;
  submission: Submission | null;
}

export const emptyDraft: Draft = {
  path: null,
  step: 'choose',
  file: null,
  uploadNote: '',
  organization: '',
  contact: '',
  helpNote: '',
};

export const initialState: RequestState = {
  version: 1,
  status: 'open',
  draft: emptyDraft,
  submission: null,
};

export const isSubmitted = (state: RequestState): boolean => state.status !== 'open';

/** True once the patient has chosen a path or typed anything. */
export function hasDraft(state: RequestState): boolean {
  if (isSubmitted(state)) return false;
  const { path, file, uploadNote, organization, contact, helpNote } = state.draft;
  return Boolean(path || file || uploadNote || organization || contact || helpNote);
}

export function editDraft(state: RequestState, patch: Partial<Draft>): RequestState {
  if (isSubmitted(state)) return state;
  return { ...state, draft: { ...state.draft, ...patch } };
}

/** Choosing or switching a path keeps everything already entered on the other one. */
export function choosePath(state: RequestState, path: Path): RequestState {
  return editDraft(state, { path, step: 'fill' });
}

export type DraftErrors = Errors<'path' | 'file' | 'note' | 'organization' | 'contact'>;

/** Validates the active path only. The inactive path's text is ignored. */
export function validateDraft(draft: Draft): DraftErrors {
  if (draft.path === 'upload') {
    return validateUpload({ file: draft.file, note: draft.uploadNote });
  }
  if (draft.path === 'help') {
    return validateHelp({
      organization: draft.organization,
      contact: draft.contact,
      note: draft.helpNote,
    });
  }
  return { path: 'Choose how you want to respond.' };
}

export interface SubmitResult {
  state: RequestState;
  errors: DraftErrors;
  submitted: boolean;
}

/**
 * Submits the active path. Refuses when the request is no longer open, so a
 * second submission can't happen while the first awaits review or follow-up.
 */
export function submit(state: RequestState, submittedOn: string): SubmitResult {
  if (isSubmitted(state)) return { state, errors: {}, submitted: false };

  const { draft } = state;
  const errors = validateDraft(draft);
  if (!isValid(errors)) return { state, errors, submitted: false };

  let submission: Submission;
  let status: RequestStatus;

  if (draft.path === 'upload' && draft.file) {
    submission = {
      path: 'upload',
      submittedOn,
      file: draft.file,
      note: draft.uploadNote.trim(),
    };
    status = rules.upload.submitted_status as RequestStatus;
  } else {
    submission = {
      path: 'help',
      submittedOn,
      organization: draft.organization.trim(),
      contact: draft.contact.trim(),
      note: draft.helpNote.trim(),
    };
    status = rules.help.submitted_status as RequestStatus;
  }

  return {
    state: { version: 1, status, draft: emptyDraft, submission },
    errors: {},
    submitted: true,
  };
}

/** What happens next for a submitted response, in the record's own words. */
export function nextStep(submission: Submission): string {
  return submission.path === 'upload' ? rules.upload.next_step : rules.help.next_step;
}

const STATUSES: RequestStatus[] = ['open', 'awaiting_review', 'help_requested'];
const STEPS: Step[] = ['choose', 'fill', 'check'];
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

function parseFile(value: unknown): FileMeta | null {
  if (!value || typeof value !== 'object') return null;
  const file = value as Record<string, unknown>;
  if (typeof file.name !== 'string' || typeof file.size !== 'number') return null;
  return { name: file.name, size: file.size, type: text(file.type) };
}

/** Reads stored state defensively. Anything unreadable becomes the initial case. */
export function parseState(raw: string | null): RequestState {
  if (!raw) return initialState;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (data.version !== 1 || !STATUSES.includes(data.status as RequestStatus)) {
      return initialState;
    }
    const status = data.status as RequestStatus;
    const d = (data.draft ?? {}) as Record<string, unknown>;
    const path = d.path === 'upload' || d.path === 'help' ? d.path : null;
    const draft: Draft = {
      path,
      step: path && STEPS.includes(d.step as Step) ? (d.step as Step) : 'choose',
      file: parseFile(d.file),
      uploadNote: text(d.uploadNote),
      organization: text(d.organization),
      contact: text(d.contact),
      helpNote: text(d.helpNote),
    };

    let submission: Submission | null = null;
    const s = data.submission as Record<string, unknown> | null | undefined;
    if (s && typeof s.submittedOn === 'string') {
      const file = parseFile(s.file);
      if (s.path === 'upload' && file) {
        submission = { path: 'upload', submittedOn: s.submittedOn, file, note: text(s.note) };
      } else if (s.path === 'help') {
        submission = {
          path: 'help',
          submittedOn: s.submittedOn,
          organization: text(s.organization),
          contact: text(s.contact),
          note: text(s.note),
        };
      }
    }

    // A submitted status without a readable response is not trustworthy.
    if (status !== 'open' && !submission) return initialState;
    if (status === 'open') return { version: 1, status, draft, submission: null };
    return { version: 1, status, draft: emptyDraft, submission };
  } catch {
    return initialState;
  }
}
