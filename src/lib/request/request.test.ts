import { describe, expect, it } from 'vitest';
import { rules } from '../case';
import {
  describeAccepted,
  formatBytes,
  validateFile,
  validateHelp,
  validateNote,
  validateUpload,
} from './rules';
import {
  choosePath,
  editDraft,
  hasDraft,
  initialState,
  parseState,
  submit,
  validateDraft,
} from './state';

const MAX = rules.upload.max_file_bytes;
const report = { name: 'scan-report.pdf', size: 1953, type: 'application/pdf' };

describe('file rules', () => {
  it('accepts each listed extension, in any case', () => {
    for (const name of ['a.pdf', 'a.PDF', 'a.Jpg', 'a.JPEG', 'a.png', 'no particular name.PnG']) {
      expect(validateFile({ name, size: 10 })).toBeNull();
    }
  });

  it('rejects unsupported types and missing files', () => {
    expect(validateFile({ name: 'unsupported.txt', size: 56 })).toMatch(/isn't supported/);
    expect(validateFile({ name: 'pdf', size: 56 })).toMatch(/isn't supported/);
    expect(validateFile(null)).toMatch(/Choose/);
  });

  it('rejects a zero-byte file', () => {
    expect(validateFile({ name: 'empty.pdf', size: 0 })).toMatch(/empty/);
  });

  it('allows a file at the size limit and rejects one byte over', () => {
    expect(validateFile({ name: 'a.pdf', size: MAX })).toBeNull();
    expect(validateFile({ name: 'a.pdf', size: MAX + 1 })).toMatch(/limit is 10 MB/);
  });

  it('describes limits from the rules', () => {
    expect(describeAccepted()).toBe('PDF, JPG or PNG');
    expect(formatBytes(MAX)).toBe('10 MB');
    expect(formatBytes(1953)).toBe('2 KB');
  });
});

describe('text rules', () => {
  it('allows a note up to the limit', () => {
    expect(validateNote('x'.repeat(1000), 1000)).toBeNull();
    expect(validateNote('x'.repeat(1001), 1000)).toMatch(/1 characters over/);
  });

  it('needs a file for upload and treats the note as optional', () => {
    expect(validateUpload({ file: report, note: '' })).toEqual({});
    expect(validateUpload({ file: null, note: '' })).toHaveProperty('file');
  });

  it('needs nonblank organization and contact for help', () => {
    expect(validateHelp({ organization: '  ', contact: '', note: '' })).toEqual({
      organization: expect.any(String),
      contact: expect.any(String),
    });
    // Either an email or a phone number is enough; neither is parsed.
    expect(validateHelp({ organization: 'Black Mesa', contact: '020 7946 0000', note: '' })).toEqual({});
    expect(validateHelp({ organization: 'Black Mesa', contact: 'records@example.org', note: '' })).toEqual({});
  });
});

describe('drafts', () => {
  it('starts open with no draft', () => {
    expect(initialState.status).toBe('open');
    expect(hasDraft(initialState)).toBe(false);
    expect(validateDraft(initialState.draft)).toHaveProperty('path');
  });

  it('keeps text from both paths when switching', () => {
    let state = choosePath(initialState, 'upload');
    state = editDraft(state, { uploadNote: 'From my GP', file: report });
    state = choosePath(state, 'help');
    state = editDraft(state, { organization: 'Black Mesa', contact: '020 7946 0000' });
    state = choosePath(state, 'upload');

    expect(state.draft.uploadNote).toBe('From my GP');
    expect(state.draft.organization).toBe('Black Mesa');
    expect(state.draft.file).toEqual(report);
    expect(hasDraft(state)).toBe(true);
  });

  it('survives a round trip through storage', () => {
    const state = editDraft(choosePath(initialState, 'help'), {
      organization: 'Black Mesa',
      step: 'check',
    });
    expect(parseState(JSON.stringify(state))).toEqual(state);
  });

  it('falls back to the initial case for unreadable storage', () => {
    expect(parseState(null)).toBe(initialState);
    expect(parseState('not json')).toBe(initialState);
    expect(parseState('{"version":2}')).toBe(initialState);
    expect(parseState('{"version":1,"status":"awaiting_review"}')).toBe(initialState);
  });
});

describe('submission', () => {
  const filled = editDraft(choosePath(initialState, 'upload'), {
    file: report,
    uploadNote: ' Sent by Black Mesa on Tuesday. ',
    organization: 'Black Mesa',
    contact: '020 7946 0000',
    helpNote: 'They are slow to reply.',
  });

  it('submits only the active path', () => {
    const upload = submit(filled, '2026-10-30');
    expect(upload.submitted).toBe(true);
    expect(upload.state.status).toBe('awaiting_review');
    expect(upload.state.submission).toEqual({
      path: 'upload',
      submittedOn: '2026-10-30',
      file: report,
      note: 'Sent by Black Mesa on Tuesday.',
    });

    const help = submit(choosePath(filled, 'help'), '2026-10-30');
    expect(help.state.status).toBe('help_requested');
    expect(help.state.submission).toEqual({
      path: 'help',
      submittedOn: '2026-10-30',
      organization: 'Black Mesa',
      contact: '020 7946 0000',
      note: 'They are slow to reply.',
    });
  });

  it('refuses an invalid draft and leaves the state alone', () => {
    const noFile = editDraft(filled, { file: null });
    const result = submit(noFile, '2026-10-30');
    expect(result.submitted).toBe(false);
    expect(result.errors).toHaveProperty('file');
    expect(result.state).toBe(noFile);
  });

  it('does not allow a second submission or further edits', () => {
    const first = submit(filled, '2026-10-30').state;
    const second = submit(first, '2026-10-31');
    expect(second.submitted).toBe(false);
    expect(second.state).toBe(first);
    expect(editDraft(first, { uploadNote: 'changed' })).toBe(first);
    expect(choosePath(first, 'help')).toBe(first);
  });

  it('persists the submitted response and clears the draft', () => {
    const first = submit(filled, '2026-10-30').state;
    const restored = parseState(JSON.stringify(first));
    expect(restored).toEqual(first);
    expect(hasDraft(restored)).toBe(false);
  });
});
