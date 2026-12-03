'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { careTeam, request, rules, scans } from '@/lib/case';
import { formatDay } from '@/lib/dates';
import { clearFile, loadFile, saveFile } from '@/lib/request/fileStore';
import { describeAccepted, formatBytes, validateFile } from '@/lib/request/rules';
import {
  choosePath,
  editDraft,
  nextStep,
  validateDraft,
  type Draft,
  type DraftErrors,
  type Path,
  type Step,
  type Submission,
} from '@/lib/request/state';
import { requestStore, useRequestState } from '@/lib/request/store';
import { cn } from '@/components/ui/cn';
import { button, card, pill, textLink } from '@/components/ui/recipes';

const scan = scans.find((item) => item.id === request.scan_id);
const scanDay = scan ? formatDay(scan.date, 'long') : 'latest';
const accepted = describeAccepted();
const maxSize = formatBytes(rules.upload.max_file_bytes);
const treatingOrganization = careTeam.find(
  (person) => 'organization' in person && person.organization,
) as { organization: string } | undefined;

const pathLabel: Record<Path, string> = {
  upload: 'Uploading the report',
  help: 'Asking Serova to help get it',
};

const update = (patch: Partial<Draft>) => requestStore.update((state) => editDraft(state, patch));

const headTitle = 'text-title leading-(--line) tracking-[-0.02em] text-balance focus:outline-none';
const sub = 'leading-[calc(22/15)] text-pretty text-ink-muted';
const stepCard = card({ size: 'form' }, 'flex animate-step-in flex-col gap-8 max-sm:gap-6');
const intro = 'flex flex-col items-start gap-3';
const copy = 'max-w-[60ch] leading-[calc(24/15)] text-pretty text-ink-body';
const stack = 'flex flex-col gap-6';
const summary = 'flex flex-col border-b border-rule';

const option = cn(
  'grid w-full grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 rounded-sm border border-rule-strong bg-raised p-6 text-left',
  'transition-[border-color,background] *:col-1 *:text-pretty hover:border-ink hover:bg-ground',
  'focus-visible:outline-offset-2 max-sm:gap-x-4 max-sm:p-4',
  'after:col-2 after:row-[1/span_2] after:mr-1.5 after:size-2.5 after:rotate-45 after:border-t after:border-r after:border-current',
  'after:transition-transform hover:after:translate-x-1',
);

const field = 'flex flex-col items-stretch gap-2';
const fieldLabel = 'text-body leading-[calc(22/15)]';
const fieldInput =
  'w-full rounded-sm border border-rule-strong bg-raised px-3.5 py-3 text-body leading-[calc(22/15)] transition-[border-color,box-shadow] hover:border-ink-muted focus-visible:border-ink focus-visible:outline-offset-2 aria-invalid:border-error';
const fieldError = 'text-small text-error';

/**
 * The scan-report request, one short step at a time:
 * a single question, that path's fields, a check screen, then a confirmation.
 */
export function RequestFlow() {
  const state = useRequestState();
  const ready = state !== null;

  // The File itself can't live in localStorage. It is held here for this visit
  // and in IndexedDB across refreshes.
  const [file, setFile] = useState<File | null>(null);
  const [fileChecked, setFileChecked] = useState(false);
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  // After a refresh, only say a file is attached if its bytes are really there.
  const restored = useRef(false);
  useEffect(() => {
    if (!ready || restored.current) return;
    restored.current = true;
    const current = requestStore.get();
    const meta = current.draft.file ?? (current.submission?.path === 'upload' ? current.submission.file : null);
    if (!meta) {
      setFileChecked(true);
      return;
    }
    void loadFile().then((stored) => {
      if (stored && stored.size === meta.size) {
        setFile(stored);
      } else if (current.draft.file) {
        requestStore.update((s) =>
          editDraft(s, { file: null, step: s.draft.step === 'check' ? 'fill' : s.draft.step }),
        );
        setFileNotice(`We couldn't keep ${meta.name} when the page reloaded. Choose it again to continue.`);
      }
      setFileChecked(true);
    });
  }, [ready]);

  // Move focus to the new step's heading so keyboard and screen-reader users
  // land where sighted users do.
  const heading = useRef<HTMLHeadingElement>(null);
  const step = state?.submission ? 'done' : state?.draft.step;
  const path = state?.draft.path;
  const firstRender = useRef(true);
  useEffect(() => {
    if (!step) return;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step, path]);

  if (!state) return <div className="min-h-[70vh]" aria-busy="true" />;

  if (state.submission) {
    return <Submitted submission={state.submission} file={file} heading={heading} />;
  }

  const { draft } = state;
  const errors: DraftErrors = showErrors ? validateDraft(draft) : {};

  const goTo = (next: Step) => {
    setShowErrors(false);
    update({ step: next });
  };

  const pick = (next: Path) => {
    setShowErrors(false);
    setFileError(null);
    requestStore.update((s) => choosePath(s, next));
  };

  const selectFile = async (selected: File | null) => {
    if (!selected) return;
    setFileNotice(null);
    const problem = validateFile(selected);
    if (problem) {
      // An invalid pick never replaces a valid file that's already attached.
      setFileError(draft.file ? `${problem} ${draft.file.name} is still attached.` : problem);
      return;
    }
    setFileError(null);
    setFile(selected);
    update({ file: { name: selected.name, size: selected.size, type: selected.type } });
    const kept = await saveFile(selected);
    if (!kept) {
      setFileNotice("This browser can't store the file, so you'll need to choose it again if the page reloads.");
    }
  };

  const removeFile = () => {
    setFile(null);
    setFileError(null);
    setFileNotice(null);
    update({ file: null });
    void clearFile();
  };

  const check = () => {
    const problems = validateDraft(draft);
    if (Object.keys(problems).length > 0) {
      setShowErrors(true);
      // Focus the first field with a problem.
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus();
      });
      return;
    }
    goTo('check');
  };

  const send = () => {
    const result = requestStore.submit();
    if (!result.submitted) {
      update({ step: 'fill' });
      setShowErrors(true);
    }
  };

  const count = `${draft.step === 'choose' ? 1 : draft.step === 'fill' ? 2 : 3} of 3`;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/" className={textLink('mb-2')}>
        Back to overview
      </Link>

      <Marked open>
        <h1 className={headTitle}>
          {request.title} by{' '}
          <span className="text-ink-muted">{formatDay(request.requested_by_date, 'weekdayShort')}</span>
        </h1>
        <p className={sub}>
          Request from <span className="text-ink">{request.requested_by}</span>
        </p>
        <p className="mt-4 max-w-[60ch] leading-[calc(24/15)] text-pretty text-ink-body">
          {request.reason} We don&rsquo;t need the scan images. Please respond by{' '}
          {formatDay(request.requested_by_date, 'weekday')}.
        </p>
      </Marked>

      {draft.step === 'choose' && (
        <div className={stepCard}>
          <StepHead heading={heading} count={count}>
            Do you have the written report?
          </StepHead>
          <ul className="flex flex-col gap-3">
            <li>
              <Option
                title="Yes, I have it"
                current={draft.path === 'upload'}
                onClick={() => pick('upload')}
              >
                Upload a {accepted}, up to {maxSize}.
              </Option>
            </li>
            <li>
              <Option
                title="No, I need help getting it"
                current={draft.path === 'help'}
                onClick={() => pick('help')}
              >
                Tell us who holds it and we&rsquo;ll follow up with you.
              </Option>
            </li>
          </ul>
        </div>
      )}

      {draft.step === 'fill' && draft.path === 'upload' && (
        <div className={stepCard}>
          <div className={intro}>
            <StepHead heading={heading} count={count}>
              Add your report
            </StepHead>
            <p className={copy}>
              The written radiology report from your {scanDay} CT scan. A photo of the page is fine.
            </p>
            <button type="button" className={textLink()} onClick={() => pick('help')}>
              I don&rsquo;t have the report
            </button>
          </div>
          <form
            className={stack}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              check();
            }}
          >
            <FilePicker
              file={draft.file}
              checking={!fileChecked}
              error={fileError ?? errors.file}
              notice={fileNotice}
              onSelect={selectFile}
              onRemove={removeFile}
            />
            <Field
              label="Add a note"
              optional
              value={draft.uploadNote}
              onChange={(uploadNote) => update({ uploadNote })}
              error={errors.note}
              max={rules.upload.max_note_characters}
              multiline
            />
            <Actions>
              <button type="submit" className={button('urgent')} disabled={!fileChecked}>
                Check your response
              </button>
              <button type="button" className={button('quiet')} onClick={() => goTo('choose')}>
                Back
              </button>
            </Actions>
          </form>
        </div>
      )}

      {draft.step === 'fill' && draft.path === 'help' && (
        <div className={stepCard}>
          <div className={intro}>
            <StepHead heading={heading} count={count}>
              Who holds the report?
            </StepHead>
            <p className={copy}>
              Tell us the hospital, clinic or clinician, and one way to reach them. We&rsquo;ll follow up
              with you about getting it.
            </p>
            <button type="button" className={textLink()} onClick={() => pick('upload')}>
              I have the report after all
            </button>
          </div>
          <form
            className={stack}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              check();
            }}
          >
            <Field
              label="Hospital, clinic or clinician"
              value={draft.organization}
              onChange={(organization) => update({ organization })}
              error={errors.organization}
              autoComplete="organization"
            >
              {treatingOrganization && !draft.organization && (
                <button
                  type="button"
                  className={pill(
                    '-mt-1 whitespace-normal text-left transition-[border-color,color] hover:border-ink hover:text-ink',
                  )}
                  onClick={() => update({ organization: treatingOrganization.organization })}
                >
                  Use {treatingOrganization.organization}
                </button>
              )}
            </Field>
            <Field
              label="Their email or phone number"
              hint="Either one is enough."
              value={draft.contact}
              onChange={(contact) => update({ contact })}
              error={errors.contact}
              autoComplete="off"
            />
            <Field
              label="Add a note"
              optional
              value={draft.helpNote}
              onChange={(helpNote) => update({ helpNote })}
              error={errors.note}
              max={rules.help.max_note_characters}
              multiline
            />
            <Actions>
              <button type="submit" className={button('urgent')}>
                Check your response
              </button>
              <button type="button" className={button('quiet')} onClick={() => goTo('choose')}>
                Back
              </button>
            </Actions>
          </form>
        </div>
      )}

      {draft.step === 'check' && draft.path && (
        <div className={stepCard}>
          <div className={intro}>
            <StepHead heading={heading} count={count}>
              Check your response
            </StepHead>
            <p className={copy}>Nothing is sent until you choose Send. You can still change anything.</p>
          </div>
          <div className={stack}>
            <dl className={summary}>
              <Row term="Your response" onChange={() => goTo('choose')}>
                {pathLabel[draft.path]}
              </Row>
              {draft.path === 'upload' ? (
                <>
                  <Row term="Report" onChange={() => goTo('fill')}>
                    {draft.file ? (
                      <>
                        {draft.file.name}
                        <span className="text-ink-muted">, {formatBytes(draft.file.size)}</span>
                      </>
                    ) : (
                      'No file'
                    )}
                  </Row>
                  <Row term="Note" onChange={() => goTo('fill')}>
                    {draft.uploadNote.trim() || <span className="text-ink-muted">No note</span>}
                  </Row>
                </>
              ) : (
                <>
                  <Row term="Who holds it" onChange={() => goTo('fill')}>
                    {draft.organization.trim()}
                  </Row>
                  <Row term="How to reach them" onChange={() => goTo('fill')}>
                    {draft.contact.trim()}
                  </Row>
                  <Row term="Note" onChange={() => goTo('fill')}>
                    {draft.helpNote.trim() || <span className="text-ink-muted">No note</span>}
                  </Row>
                </>
              )}
            </dl>
            <p className={copy}>
              After you send it: {draft.path === 'upload' ? rules.upload.next_step : rules.help.next_step}
            </p>
            <Actions>
              <button type="button" className={button('urgent')} onClick={send}>
                Send to Serova
              </button>
              <button type="button" className={button('quiet')} onClick={() => goTo('fill')}>
                Back
              </button>
            </Actions>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- submitted

function Submitted({
  submission,
  file,
  heading,
}: {
  submission: Submission;
  file: File | null;
  heading: React.RefObject<HTMLHeadingElement | null>;
}) {
  const upload = submission.path === 'upload';

  // Offer the stored file back if its bytes were kept. Metadata alone is
  // enough to show what was sent.
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setFileUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/" className={textLink('mb-2')}>
        Back to overview
      </Link>

      <Marked open={false}>
        <h1 ref={heading} tabIndex={-1} className={headTitle}>
          {upload ? 'Your report is with Serova' : 'We have your request for help'}
        </h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className={sub}>Sent {formatDay(submission.submittedOn, 'full')}.</p>
          <span className={pill()}>{upload ? 'Awaiting review' : 'Help requested'}</span>
        </div>
      </Marked>

      <div className={stepCard}>
        <div className={intro}>
          <p className="max-w-[40ch] text-lede text-pretty">{nextStep(submission)}</p>
          <p className={copy}>
            Your case review is still planned for {formatDay(request.review_date)}.
            {upload
              ? ` The ${scan ? formatDay(scan.date) : 'latest'} scan has no findings until your clinical team has reviewed the report.`
              : ''}{' '}
            You can&rsquo;t send another response while this one is {upload ? 'awaiting review' : 'being followed up'}.
          </p>
        </div>

        <div className={stack}>
          <dl className={summary} aria-label="What you sent">
            <Row term="Your response">{pathLabel[submission.path]}</Row>
            {submission.path === 'upload' ? (
              <Row term="Report">
                {fileUrl ? (
                  <a href={fileUrl} target="_blank" rel="noreferrer" className={textLink()}>
                    {submission.file.name}
                  </a>
                ) : (
                  submission.file.name
                )}
                <span className="text-ink-muted">, {formatBytes(submission.file.size)}</span>
              </Row>
            ) : (
              <>
                <Row term="Who holds it">{submission.organization}</Row>
                <Row term="How to reach them">{submission.contact}</Row>
              </>
            )}
            <Row term="Note">{submission.note || <span className="text-ink-muted">No note</span>}</Row>
          </dl>

          <Actions>
            <Link href="/" className={button()}>
              Back to overview
            </Link>
          </Actions>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pieces

/**
 * The request's heading on the page ground, marked like its item in the
 * Overview feed: orange while it is open, ink once a response is sent.
 */
function Marked({ open, children }: { open: boolean; children: ReactNode }) {
  // The feed's marker: a dot in a halo on the first line, then a line that
  // fades out down the side of the copy. Orange only while the request is open.
  return (
    <header
      className={cn(
        'relative grid grid-cols-[28px_minmax(0,1fr)] gap-x-4 pb-3 [--line:44px]',
        'max-sm:grid-cols-[20px_minmax(0,1fr)] max-sm:gap-x-3 max-sm:[--line:30px]',
        'before:absolute before:top-[calc(var(--line)/2_+_18px)] before:bottom-0 before:left-[13.5px] before:w-px before:rounded-[1px]',
        'before:bg-linear-to-b/srgb before:from-(--mark) before:to-transparent',
        'max-sm:before:top-[calc(var(--line)/2_+_12px)] max-sm:before:left-[9.5px]',
        open
          ? '[--mark:var(--color-urgent)] [--mark-wash:var(--color-urgent-wash)]'
          : '[--mark:var(--color-ink)] [--mark-wash:color-mix(in_srgb,var(--color-ink)_15%,transparent)]',
      )}
    >
      <span
        className="mt-[calc((var(--line)_-_12px)/2)] size-3 justify-self-center rounded-full bg-(--mark) shadow-[0_0_0_8px_var(--mark-wash)] max-sm:mt-[calc((var(--line)_-_10px)/2)] max-sm:size-2.5 max-sm:shadow-[0_0_0_5px_var(--mark-wash)]"
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-col items-start">{children}</div>
    </header>
  );
}

function StepHead({
  heading,
  count,
  children,
}: {
  heading: React.RefObject<HTMLHeadingElement | null>;
  count: string;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full items-baseline justify-between gap-4">
      <h2 ref={heading} tabIndex={-1} className="text-title text-balance focus:outline-none">
        {children}
      </h2>
      <span className="flex-none font-mono text-label text-ink-muted">{count}</span>
    </div>
  );
}

/** One answer to the first question. The answer already in the draft is outlined in ink and tagged. */
function Option({
  title,
  current,
  onClick,
  children,
}: {
  title: string;
  current: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className={cn(option, current && 'border-ink')} onClick={onClick}>
      <span
        className={cn(
          'text-lede leading-[1.3] tracking-[-0.01em]',
          current && 'flex flex-wrap items-center gap-x-3 gap-y-1',
        )}
      >
        {title}
        {current && (
          <span className="rounded-full border border-rule-strong px-2.5 py-0.5 text-small leading-[1.4] tracking-normal text-ink-muted">
            Your draft
          </span>
        )}
      </span>
      <span className="text-ink-muted">{children}</span>
    </button>
  );
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-3 pt-2 max-sm:*:flex-auto">{children}</div>;
}

function Row({ term, onChange, children }: { term: string; onChange?: () => void; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(8rem,2fr)_5fr_auto] gap-x-gutter border-t border-rule py-4 max-sm:grid-cols-[1fr_auto]">
      <dt className="text-ink-muted max-sm:col-span-full">{term}</dt>
      <dd className="min-w-0 wrap-anywhere whitespace-pre-wrap">{children}</dd>
      {onChange && (
        <dd>
          <button type="button" className={textLink()} onClick={onChange}>
            Change<span className="sr-only"> {term.toLowerCase()}</span>
          </button>
        </dd>
      )}
    </div>
  );
}

function Field({
  label,
  hint,
  optional,
  value,
  onChange,
  error,
  max,
  multiline,
  autoComplete,
  children,
}: {
  label: string;
  hint?: string;
  optional?: boolean;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  max?: number;
  multiline?: boolean;
  autoComplete?: string;
  children?: ReactNode;
}) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`, max && `${id}-count`]
    .filter(Boolean)
    .join(' ');
  const shared = {
    id,
    value,
    className: cn(fieldInput, multiline && 'min-h-30 resize-y'),
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy || undefined,
    autoComplete,
  };

  return (
    <div className={field}>
      <label htmlFor={id} className={fieldLabel}>
        {label}
        {optional && <span className="text-ink-muted"> (optional)</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="-mt-1.5 text-small text-ink-muted">
          {hint}
        </p>
      )}
      {multiline ? (
        <textarea {...shared} rows={4} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input {...shared} type="text" required={!optional} onChange={(event) => onChange(event.target.value)} />
      )}
      <div className="flex min-h-[1.3rem] justify-between gap-4">
        <p id={`${id}-error`} className={fieldError} role="alert">
          {error}
        </p>
        {max !== undefined && (
          <p
            id={`${id}-count`}
            className="text-small text-ink-muted data-[over=true]:text-error"
            data-over={value.length > max}
          >
            {value.length.toLocaleString('en-GB')} / {max.toLocaleString('en-GB')}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

function FilePicker({
  file,
  checking,
  error,
  notice,
  onSelect,
  onRemove,
}: {
  file: { name: string; size: number } | null;
  checking: boolean;
  error?: string | null;
  notice: string | null;
  onSelect: (file: File | null) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const choose = () => input.current?.click();

  return (
    <div className={field}>
      <span id={`${id}-label`} className={fieldLabel}>
        Report file
      </span>
      <input
        ref={input}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        accept={rules.upload.accepted_extensions.join(',')}
        onChange={(event) => {
          onSelect(event.target.files?.[0] ?? null);
          // Clear the input so picking the same file again still fires a change.
          event.target.value = '';
        }}
      />

      {file && !checking ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-sm border border-rule-strong bg-ground px-6 py-4">
          <div className="flex min-w-0 flex-[1_1_12rem] flex-col wrap-anywhere">
            <span>{file.name}</span>
            <span className="text-small text-ink-muted">{formatBytes(file.size)}, attached</span>
          </div>
          <button type="button" className={textLink()} onClick={choose}>
            Replace
          </button>
          <button type="button" className={textLink()} onClick={onRemove}>
            Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="flex w-full flex-col items-start gap-1 rounded-sm border border-dashed border-rule-strong bg-ground px-6 py-8 text-left transition-[border-color,background] hover:border-ink focus-visible:outline-offset-2 disabled:cursor-progress disabled:text-ink-muted data-[dragging=true]:border-ink data-[dragging=true]:bg-sunken data-[invalid=true]:border-error"
          data-dragging={dragging}
          data-invalid={error ? true : undefined}
          aria-labelledby={`${id}-label ${id}-drop`}
          aria-describedby={error ? `${id}-error` : undefined}
          disabled={checking}
          onClick={choose}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            onSelect(event.dataTransfer.files[0] ?? null);
          }}
        >
          <span id={`${id}-drop`}>{checking ? 'Checking for your file' : 'Choose a file, or drop it here'}</span>
          <span className="text-small text-ink-muted">
            {describeAccepted()}, up to {formatBytes(rules.upload.max_file_bytes)}. One file.
          </span>
        </button>
      )}

      <p id={`${id}-error`} className={cn(fieldError, 'empty:hidden')} role="alert">
        {error}
      </p>
      {notice && (
        <p className="text-small text-ink-muted" role="status">
          {notice}
        </p>
      )}
    </div>
  );
}
