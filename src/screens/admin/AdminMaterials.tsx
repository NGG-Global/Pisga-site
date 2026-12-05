import { BookOpen, CirclePlay, File, FileText, Link2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ICON, LoadError, Loading, Tag } from '../../components/ui';
import { strings } from '../../content/strings';
import { useAddMaterialLink, useRemoveMaterial, useSessions, useSetMaterialPublished, useUploadMaterial } from '../../data/hooks';
import type { Material, Session } from '../../data/types';
import { linkHost, materialKind, MAX_UPLOAD_MB, normaliseLink, UPLOAD_ACCEPT, type MaterialKind } from '../../lib/materials';
import { errorText } from './AdminLayout';

const KIND_ICON: Record<MaterialKind, typeof File> = { presentation: File, document: FileText, video: CirclePlay, link: Link2, file: BookOpen };

/** One material: what it is, whether participants see it, and the actions on it. */
function MaterialRow({ material, onError }: { material: Material; onError: (message: string) => void }) {
  const a = strings.admin.materials;
  const setPublished = useSetMaterialPublished();
  const remove = useRemoveMaterial();
  const kind = materialKind(material);
  const Icon = KIND_ICON[kind];
  const detail = material.source === 'link' ? linkHost(material) : material.fileExt?.toUpperCase();
  const busy = setPublished.isPending || remove.isPending;

  return (
    <div className="admin-row material-row">
      <Icon {...ICON} />
      <span className="admin-row__text">
        <strong>{material.title}</strong>
        <span className="small muted">
          {strings.materials.kinds[kind]}
          {detail && (
            <>
              {' · '}
              <span className="ltr">{detail}</span>
            </>
          )}
        </span>
      </span>
      <Tag tone={material.published ? 'done' : 'soon'}>{material.published ? a.published : a.draft}</Tag>
      <span className="material-row__actions">
        <button
          type="button"
          className="btn btn--secondary"
          disabled={busy}
          onClick={() => setPublished.mutate({ material, published: !material.published }, { onError: (e) => onError(errorText(e)) })}
        >
          {material.published ? a.unpublish : a.publish}
        </button>
        <button
          type="button"
          className="btn btn--secondary"
          disabled={busy}
          onClick={() => {
            if (window.confirm(a.removeConfirm(material.title))) remove.mutate(material, { onError: (e) => onError(errorText(e)) });
          }}
        >
          {strings.common.remove}
        </button>
      </span>
    </div>
  );
}

/** Adds a file or a link to a session, published at once or kept as a draft. */
function AddMaterialForm({ sessions, fixedSession }: { sessions: Session[]; fixedSession?: number }) {
  const a = strings.admin.materials;
  const upload = useUploadMaterial();
  const addLink = useAddMaterialLink();
  const [source, setSource] = useState<'file' | 'link'>('file');
  const [sessionNumber, setSessionNumber] = useState<string>(fixedSession ? String(fixedSession) : '');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [publish, setPublish] = useState(true);
  const [fileKey, setFileKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const busy = upload.isPending || addLink.isPending;
  const id = (name: string) => `mat-${fixedSession ?? 'all'}-${name}`;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setAdded(null);
    const number = Number(sessionNumber);
    const name = title.trim();
    if (!number) return setError(a.errorSession);
    if (!name) return setError(a.errorTitle);
    try {
      if (source === 'file') {
        if (!file) return setError(a.errorFile);
        if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return setError(a.errorSize(MAX_UPLOAD_MB));
        await upload.mutateAsync({ sessionNumber: number, title: name, file, published: publish });
        setFile(null);
        setFileKey((k) => k + 1);
      } else {
        const link = normaliseLink(url);
        if (!link) return setError(a.errorLink);
        await addLink.mutateAsync({ sessionNumber: number, title: name, url: link, published: publish });
        setUrl('');
      }
      setAdded(publish ? a.addedPublished(name) : a.addedDraft(name));
      setTitle('');
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <form className="stack gap-4" onSubmit={submit} noValidate>
      <h3 className="h3">{a.add}</h3>
      <div className="filters" role="group" aria-label={a.sourceAria}>
        <button type="button" className="pill" aria-pressed={source === 'file'} onClick={() => setSource('file')}>
          {a.sourceFile}
        </button>
        <button type="button" className="pill" aria-pressed={source === 'link'} onClick={() => setSource('link')}>
          {a.sourceLink}
        </button>
      </div>
      <div className="form-grid form-grid--2">
        {!fixedSession && (
          <div className="field">
            <label htmlFor={id('session')}>{a.session}</label>
            <select id={id('session')} className="select" value={sessionNumber} onChange={(e) => setSessionNumber(e.target.value)}>
              <option value="">{a.chooseSession}</option>
              {sessions.map((s) => (
                <option key={s.number} value={s.number}>
                  {strings.common.session(s.number)}
                  {s.title ? ` · ${s.title}` : ''}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="field">
          <label htmlFor={id('title')}>{a.title}</label>
          <input id={id('title')} className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        {source === 'file' ? (
          <div className="field">
            <label htmlFor={id('file')}>{a.file}</label>
            <input
              key={fileKey}
              id={id('file')}
              className="input"
              style={{ paddingTop: 12 }}
              type="file"
              accept={UPLOAD_ACCEPT}
              aria-describedby={id('file-hint')}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <span id={id('file-hint')} className="field__hint">
              {a.fileHint(MAX_UPLOAD_MB)}
            </span>
          </div>
        ) : (
          <div className="field">
            <label htmlFor={id('url')}>{a.url}</label>
            <input
              id={id('url')}
              className="input ltr"
              dir="ltr"
              type="url"
              inputMode="url"
              placeholder="https://"
              autoComplete="off"
              aria-describedby={id('url-hint')}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <span id={id('url-hint')} className="field__hint">
              {a.urlHint}
            </span>
          </div>
        )}
      </div>
      <label className="check">
        <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
        {a.publishNow}
      </label>
      {error && (
        <p className="note note--error" role="alert">
          {error}
        </p>
      )}
      {added && !error && (
        <p className="note note--ok" role="status">
          {added}
        </p>
      )}
      <button type="submit" className="btn btn--primary" style={{ alignSelf: 'flex-start' }} disabled={busy}>
        {busy ? (source === 'file' ? a.uploading : strings.common.saving) : a.submit}
      </button>
    </form>
  );
}

/** The materials of one session, or of every session, with the form to add more. */
export function MaterialsManager({ sessions, fixedSession }: { sessions: Session[]; fixedSession?: number }) {
  const a = strings.admin.materials;
  const [error, setError] = useState<string | null>(null);
  const shown = fixedSession ? sessions.filter((s) => s.number === fixedSession) : sessions;
  const withMaterials = shown.filter((s) => s.materials.length > 0);

  return (
    <div className="stack gap-6">
      {withMaterials.length === 0 ? (
        <p className="small muted">{a.empty}</p>
      ) : (
        <div className="stack gap-5">
          {withMaterials.map((session) => (
            <div key={session.number} className="stack gap-2">
              {!fixedSession && (
                <h3 className="label">
                  {strings.common.session(session.number)}
                  {session.title ? ` · ${session.title}` : ''}
                </h3>
              )}
              <div className="rows">
                {[...session.materials]
                  .sort((x, y) => y.sortOrder - x.sortOrder)
                  .map((material) => (
                    <MaterialRow key={material.id} material={material} onError={setError} />
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {error && (
        <p className="note note--error" role="alert">
          {error}
        </p>
      )}
      <AddMaterialForm sessions={sessions} fixedSession={fixedSession} />
    </div>
  );
}

/** Content management · learning materials of every session. */
export function AdminMaterials() {
  const sessions = useSessions();
  const a = strings.admin.materials;
  return (
    <section className="card stack gap-5">
      <div className="stack gap-2">
        <h2 className="h3">{a.heading}</h2>
        <p className="small muted prose">{a.intro}</p>
      </div>
      {sessions.isPending && <Loading />}
      {sessions.isError && <LoadError onRetry={() => void sessions.refetch()} />}
      {sessions.data && <MaterialsManager sessions={sessions.data} />}
    </section>
  );
}
