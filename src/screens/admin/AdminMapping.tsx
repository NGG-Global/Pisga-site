import { useState, type FormEvent } from 'react';
import { LoadError, Loading, Tag } from '../../components/ui';
import { strings } from '../../content/strings';
import { useGates, useSaveSettings, useSaveStatement, useSettings, useStatements } from '../../data/hooks';
import type { Gate, MappingStatement, Settings } from '../../data/types';
import { isQuestionnaireComplete, STATEMENTS_PER_GATE } from '../../lib/programme';
import { errorText, SaveBar } from './AdminLayout';

const slotKey = (gate: number, order: number) => `${gate}.${order}`;

/** The texts of the questionnaire that staff edit, in the order they appear to a participant. */
const TEXT_FIELDS = ['mappingTitle', 'mappingSubtitle', 'mappingIntro', 'mappingIntroEnd', 'mappingFocusQuestion', 'mappingOpenQuestion'] as const;
type TextField = (typeof TEXT_FIELDS)[number];

function Form({ gates, statements, settings }: { gates: Gate[]; statements: MappingStatement[]; settings: Settings }) {
  const a = strings.admin.mapping;
  const saveStatement = useSaveStatement();
  const saveSettings = useSaveSettings();
  const stored = (gate: number, order: number) => statements.find((s) => s.gateNumber === gate && s.sortOrder === order);
  const slots = gates.flatMap((g) => Array.from({ length: STATEMENTS_PER_GATE }, (_, i) => ({ gate: g.number, order: i + 1, key: slotKey(g.number, i + 1) })));
  const [titles, setTitles] = useState<Record<string, string>>(() => Object.fromEntries(slots.map((slot) => [slot.key, stored(slot.gate, slot.order)?.title ?? ''])));
  const [bodies, setBodies] = useState<Record<string, string>>(() => Object.fromEntries(slots.map((slot) => [slot.key, stored(slot.gate, slot.order)?.body ?? ''])));
  const [texts, setTexts] = useState<Record<TextField, string>>(() => Object.fromEntries(TEXT_FIELDS.map((f) => [f, settings[f]])) as Record<TextField, string>);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const complete = isQuestionnaireComplete(statements, gates, settings);
  const labels: Record<TextField, string> = {
    mappingTitle: a.title,
    mappingSubtitle: a.subtitle,
    mappingIntro: a.introStart,
    mappingIntroEnd: a.introEnd,
    mappingFocusQuestion: a.focusQuestion,
    mappingOpenQuestion: a.openQuestion,
  };
  const required: TextField[] = ['mappingFocusQuestion', 'mappingOpenQuestion'];

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setSaved(false);
    setError(null);
    try {
      for (const slot of slots) {
        const title = titles[slot.key].trim();
        const body = bodies[slot.key].trim();
        const current = stored(slot.gate, slot.order);
        // An empty slot is left as it is: a statement that exists cannot be blanked, only reworded.
        if (body !== '' && (body !== current?.body || title !== (current?.title ?? ''))) {
          await saveStatement.mutateAsync({ gateNumber: slot.gate, sortOrder: slot.order, title, body });
        }
      }
      const patch: Partial<Settings> = {};
      for (const field of TEXT_FIELDS) if (texts[field].trim() !== settings[field]) patch[field] = texts[field].trim();
      if (Object.keys(patch).length > 0) await saveSettings.mutateAsync(patch);
      setSaved(true);
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  }

  return (
    <>
      <section className="card stack gap-3">
        <div className="row row--between row--wrap">
          <strong className="h3">{a.publish}</strong>
          <Tag tone={settings.mappingPublished ? 'done' : 'soon'}>{settings.mappingPublished ? a.published : a.notPublished}</Tag>
        </div>
        {!complete && !settings.mappingPublished && <span className="small muted">{a.incomplete}</span>}
        <button
          type="button"
          className="btn btn--secondary"
          style={{ alignSelf: 'flex-start' }}
          disabled={saveSettings.isPending || (!settings.mappingPublished && !complete)}
          onClick={() => saveSettings.mutate({ mappingPublished: !settings.mappingPublished })}
        >
          {settings.mappingPublished ? a.unpublishAction : a.publishAction}
        </button>
      </section>

      <form className="card stack gap-6" onSubmit={submit}>
        <p className="small muted">{a.intro}</p>
        <p className="note note--info">{a.editWarning}</p>

        <fieldset className="stack gap-4" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="h3" style={{ padding: 0, marginBottom: 16 }}>{a.texts}</legend>
          {TEXT_FIELDS.map((field) => (
            <div key={field} className="field">
              <label htmlFor={`mt-${field}`}>
                {labels[field]}
                {required.includes(field) && settings[field] === '' && <span style={{ color: 'var(--color-error)' }}> · {a.missing}</span>}
              </label>
              {field === 'mappingTitle' || field === 'mappingSubtitle' ? (
                <input id={`mt-${field}`} className="input" value={texts[field]} onChange={(e) => setTexts({ ...texts, [field]: e.target.value })} />
              ) : (
                <textarea
                  id={`mt-${field}`}
                  className="textarea"
                  style={{ minHeight: field === 'mappingIntro' || field === 'mappingIntroEnd' ? 140 : 72 }}
                  aria-describedby={field === 'mappingIntroEnd' ? 'mt-intro-end-hint' : undefined}
                  value={texts[field]}
                  onChange={(e) => setTexts({ ...texts, [field]: e.target.value })}
                />
              )}
              {field === 'mappingIntroEnd' && <span id="mt-intro-end-hint" className="field__hint">{a.introEndHint}</span>}
            </div>
          ))}
        </fieldset>

        <div className="stack gap-2">
          <h2 className="h3">{a.statements}</h2>
          <span className="small muted">{a.statementsHint}</span>
        </div>
        {gates.map((g) => (
          <fieldset key={g.number} className="stack gap-4" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="h3" style={{ padding: 0, marginBottom: 12 }}>
              <span className="num">{String(g.number).padStart(2, '0')}</span> · {g.title}
            </legend>
            {slots.filter((slot) => slot.gate === g.number).map(({ key, order }) => (
              <div key={key} className="stack gap-2">
                <span className="field__label">
                  {a.statement(g.number, order)}
                  {!stored(g.number, order) && <span style={{ color: 'var(--color-error)' }}> · {a.missing}</span>}
                </span>
                <input className="input" aria-label={`${a.statement(g.number, order)} · ${a.statementTitle}`} placeholder={a.statementTitle} value={titles[key]} onChange={(e) => setTitles({ ...titles, [key]: e.target.value })} />
                <textarea className="textarea" style={{ minHeight: 104 }} aria-label={`${a.statement(g.number, order)} · ${a.statementBody}`} placeholder={a.statementBody} value={bodies[key]} onChange={(e) => setBodies({ ...bodies, [key]: e.target.value })} />
              </div>
            ))}
          </fieldset>
        ))}
        <SaveBar busy={busy} saved={saved} error={error} />
      </form>
    </>
  );
}

export function AdminMapping() {
  const gates = useGates();
  const statements = useStatements();
  const settings = useSettings();
  const queries = [gates, statements, settings];
  if (queries.some((q) => q.isError)) return <LoadError onRetry={() => queries.forEach((q) => void q.refetch())} />;
  if (!gates.data || !statements.data || !settings.data) return <Loading />;
  return <Form gates={gates.data} statements={statements.data} settings={settings.data} />;
}
