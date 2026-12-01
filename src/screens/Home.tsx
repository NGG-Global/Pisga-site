import { ArrowLeft, Flag, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMe } from '../auth/AuthProvider';
import { NextSessionCard, ResourceCard } from '../components/cards';
import { JourneyMap } from '../components/JourneyMap';
import { Page } from '../components/Shell';
import { AdvisorIcon, ICON, LoadError, Loading, ProgressBar, Tag } from '../components/ui';
import { strings } from '../content/strings';
import {
  useGates, useJournalEntries, useJournalQuestions, useMapping, useNorthStar, useSessions, useSettings, useStatements,
} from '../data/hooks';
import { isParticipant, isStaff, type Round, type Session } from '../data/types';
import { allMaterials } from '../lib/materials';
import { isEndRoundOpen, isQuestionnaireComplete, isStationOpen, nextSession } from '../lib/programme';
import { today as getToday } from '../lib/today';
import { brand } from '../theme/brand';
import { isStationWritten } from './Journal';

/** The participant's next task: the mapping questionnaire while it is open, then the newest unwritten reflection. */
function TaskCard({ sessions, today }: { sessions: Session[]; today: string }) {
  const settings = useSettings();
  const statements = useStatements();
  const gates = useGates();
  const mapping = useMapping();
  const questions = useJournalQuestions();
  const entries = useJournalEntries();
  const northStar = useNorthStar();
  const h = strings.home;
  const ready = settings.data && statements.data && gates.data && mapping.data && questions.data && entries.data && northStar.data;

  let body = <Loading />;
  if (ready) {
    const round: Round = isEndRoundOpen(sessions, today) ? 'end' : 'start';
    const published = settings.data.mappingPublished && isQuestionnaireComplete(statements.data, gates.data, settings.data.mappingOpenQuestion);
    const mappingDone = !!mapping.data.completedAt[round];
    const pendingStation = [...sessions]
      .sort((a, b) => b.number - a.number)
      .find((s) => isStationOpen(s, today) && questions.data.some((q) => q.sessionNumber === s.number) && !isStationWritten(s, questions.data, entries.data, northStar.data));

    if (published && !mappingDone) {
      const answered = mapping.data.responses.filter((r) => r.round === round).length;
      body = (
        <>
          <p>{round === 'end' ? h.taskMappingEnd : h.taskMappingStart}</p>
          <span className="label">{round === 'end' ? h.taskMappingEndDue : h.taskMappingStartDue}</span>
          <ProgressBar label={h.taskMappingProgress} value={answered} max={statements.data.length} />
          <Link className="btn btn--soft btn--block" to={`/journal/mapping/${round}`}>
            {h.taskDo}
            <ArrowLeft {...ICON} />
          </Link>
        </>
      );
    } else if (pendingStation) {
      body = (
        <>
          <p>{h.taskReflection(pendingStation.number)}</p>
          <Link className="btn btn--soft btn--block push-down" to={`/journal/station/${pendingStation.number}`}>
            {h.taskDo}
            <ArrowLeft {...ICON} />
          </Link>
        </>
      );
    } else if (!published && !mappingDone) {
      body = (
        <>
          <p>{h.taskPreparing}</p>
          <span style={{ alignSelf: 'flex-start' }}>
            <Tag tone="soon">{strings.mappingCard.preparingTag}</Tag>
          </span>
        </>
      );
    } else {
      body = (
        <>
          <p>{h.taskNone}</p>
          <span className="small muted">{h.taskNoneSub}</span>
          {(mapping.data.completedAt.start || mapping.data.completedAt.end) && (
            <Link className="btn btn--soft btn--block push-down" to="/journal/map">
              {h.toMap}
              <ArrowLeft {...ICON} />
            </Link>
          )}
        </>
      );
    }
  }

  return (
    <section className="card stack gap-4">
      <div className="card__head">
        <Flag {...ICON} />
        <h2 className="h3">{h.nextTask}</h2>
      </div>
      {body}
    </section>
  );
}

function AdvisorCard() {
  const settings = useSettings();
  const h = strings.home;
  return (
    <section className="card card--navy stack gap-4 start">
      <img className="card__ridge" src={brand.graphics.ridge} alt="" aria-hidden="true" />
      <div className="card__head">
        <AdvisorIcon />
        <h2 className="h3">{strings.nav.advisor}</h2>
      </div>
      <p>{h.advisorText}</p>
      {settings.data && !settings.data.advisorEnabled ? (
        <Tag tone="done">{h.advisorSoon}</Tag>
      ) : (
        <Link className="btn btn--on-navy" to="/advisor">
          {h.advisorCta}
          <ArrowLeft {...ICON} />
        </Link>
      )}
    </section>
  );
}

function AdminCard() {
  const h = strings.home;
  return (
    <section className="card stack gap-4 start">
      <div className="card__head">
        <Settings {...ICON} />
        <h2 className="h3">{strings.nav.admin}</h2>
      </div>
      <p>{h.adminText}</p>
      <Link className="btn btn--soft push-down" to="/admin">
        {h.adminCta}
        <ArrowLeft {...ICON} />
      </Link>
    </section>
  );
}

export function Home() {
  const me = useMe();
  const sessions = useSessions();
  const today = getToday();
  const h = strings.home;
  const participant = isParticipant(me.role);
  const next = sessions.data ? nextSession(sessions.data, today) : null;
  const recent = sessions.data ? allMaterials(sessions.data).slice(0, 3) : [];

  return (
    <Page>
      <section className="hero">
        <div className="hero__text">
          <span className="muted">{h.greeting(me.displayName)}</span>
          <h1 className="h1">{h.title}</h1>
          <span className="brush-rule" aria-hidden="true" />
          <p className="prose">{participant ? h.intro : h.introStaff}</p>
          <div className="actions">
            {participant && (
              <Link className="btn btn--primary" to="/journal">
                {h.continueJourney}
                <ArrowLeft {...ICON} />
              </Link>
            )}
            <Link className={`btn ${participant ? 'btn--secondary' : 'btn--primary'}`} to="/sessions">
              {h.allSessions}
            </Link>
          </div>
        </div>
        {sessions.data && <JourneyMap sessions={sessions.data} today={today} />}
      </section>

      {sessions.isPending && <Loading />}
      {sessions.isError && <LoadError onRetry={() => void sessions.refetch()} />}

      {sessions.data && (
        <>
          <div className="grid">
            {next ? (
              <NextSessionCard session={next} today={today} />
            ) : (
              <section className="card stack gap-3">
                <h2 className="h3">{h.allDone}</h2>
              </section>
            )}
            {participant && <TaskCard sessions={sessions.data} today={today} />}
            {participant && <AdvisorCard />}
            {isStaff(me.role) && <AdminCard />}
          </div>

          <section className="stack gap-5">
            <div className="row row--between row--wrap">
              <h2 className="h2">{h.recentMaterials}</h2>
              <Link className="link" to="/materials">
                {h.allMaterials}
                <ArrowLeft {...ICON} />
              </Link>
            </div>
            {recent.length === 0 ? (
              <p className="muted">{h.noMaterials}</p>
            ) : (
              <div className="grid">
                {recent.map((material) => (
                  <ResourceCard key={material.id} material={material} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </Page>
  );
}
