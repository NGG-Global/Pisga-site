import { useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ICON, LoadError, Loading } from '../../components/ui';
import { strings } from '../../content/strings';
import { useGates, useSaveSession, useSessions } from '../../data/hooks';
import type { Gate, Session, SessionStatus } from '../../data/types';
import { pad2 } from '../../lib/dates';
import { errorText, SaveBar } from './AdminLayout';
import { MaterialsManager } from './AdminMaterials';

const clean = (value: string): string | null => (value.trim() === '' ? null : value.trim());

function DetailsForm({ session, gates }: { session: Session; gates: Gate[] }) {
  const a = strings.admin.session;
  const save = useSaveSession();
  const [title, setTitle] = useState(session.title ?? '');
  const [date, setDate] = useState(session.date ?? '');
  const [location, setLocation] = useState(session.location ?? '');
  const [gate, setGate] = useState(session.gateNumber ? String(session.gateNumber) : '');
  const [description, setDescription] = useState(session.description ?? '');
  const [status, setStatus] = useState<SessionStatus>(session.status);
  const [speakers, setSpeakers] = useState<string[]>(session.speakers.map((s) => s.name));
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await save.mutateAsync({
        number: session.number,
        input: {
          title: clean(title),
          date: clean(date),
          location: clean(location),
          gateNumber: gate ? Number(gate) : null,
          description: clean(description),
          status,
          speakers: speakers.map((s) => s.trim()).filter(Boolean),
        },
      });
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <form className="card stack gap-5" onSubmit={submit}>
      <h2 className="h3">{a.heading(session.number)}</h2>
      <div className="form-grid form-grid--2">
        <div className="field">
          <label htmlFor="s-title">{a.title}</label>
          <input id="s-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="s-date">{a.date}</label>
          <input id="s-date" className="input" type="date" aria-describedby="s-date-hint" value={date} onChange={(e) => setDate(e.target.value)} />
          <span id="s-date-hint" className="field__hint">{a.dateHint}</span>
        </div>
        <div className="field">
          <label htmlFor="s-location">{a.location}</label>
          <input id="s-location" className="input" value={location} onChange={(e) => setLocation(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="s-gate">{a.gate}</label>
          <select id="s-gate" className="select" value={gate} onChange={(e) => setGate(e.target.value)}>
            <option value="">{a.noGate}</option>
            {gates.map((g) => (
              <option key={g.number} value={g.number}>
                {pad2(g.number)} · {g.title}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="s-status">{a.status}</label>
          <select id="s-status" className="select" aria-describedby="s-status-hint" value={status} onChange={(e) => setStatus(e.target.value as SessionStatus)}>
            <option value="scheduled">{a.statusScheduled}</option>
            <option value="completed">{a.statusCompleted}</option>
          </select>
          <span id="s-status-hint" className="field__hint">{a.statusHint}</span>
        </div>
      </div>
      <div className="field">
        <label htmlFor="s-description">{a.description}</label>
        <textarea id="s-description" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <fieldset className="stack gap-3" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="field__label" style={{ padding: 0, marginBottom: 12 }}>{a.speakers}</legend>
        {speakers.map((name, i) => (
          <div key={i} className="inline">
            <input className="input" aria-label={`${a.speakerName} ${i + 1}`} value={name} onChange={(e) => setSpeakers(speakers.map((s, j) => (j === i ? e.target.value : s)))} />
            <button type="button" className="btn btn--secondary" onClick={() => setSpeakers(speakers.filter((_, j) => j !== i))}>
              {strings.common.remove}
            </button>
          </div>
        ))}
        <button type="button" className="link" onClick={() => setSpeakers([...speakers, ''])}>
          {a.addSpeaker}
        </button>
      </fieldset>
      <SaveBar busy={save.isPending} saved={save.isSuccess} error={error} />
    </form>
  );
}

export function AdminSessionEdit() {
  const number = Number(useParams().number);
  const sessions = useSessions();
  const gates = useGates();
  const session = sessions.data?.find((s) => s.number === number);

  return (
    <>
      <Link className="link" style={{ alignSelf: 'flex-start' }} to="/admin/sessions">
        <ArrowRight {...ICON} />
        {strings.admin.backToList}
      </Link>
      {(sessions.isPending || gates.isPending) && <Loading />}
      {(sessions.isError || gates.isError) && <LoadError onRetry={() => void Promise.all([sessions.refetch(), gates.refetch()])} />}
      {sessions.data && !session && <p className="small muted">{strings.sessions.notFound}</p>}
      {session && gates.data && sessions.data && (
        <>
          <DetailsForm key={`d-${session.number}`} session={session} gates={gates.data} />
          <section className="card stack gap-5">
            <h2 className="h3">{strings.admin.materials.heading}</h2>
            <MaterialsManager sessions={sessions.data} fixedSession={session.number} />
          </section>
        </>
      )}
    </>
  );
}
