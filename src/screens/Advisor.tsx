import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { FileText, Send } from 'lucide-react';
import { Page } from '../components/Shell';
import { ICON, LoadError, Loading, PageTitle, Tag } from '../components/ui';
import { strings } from '../content/strings';
import { api } from '../data';
import { useSettings } from '../data/hooks';
import type { AdvisorMessage } from '../data/types';
import { brand } from '../theme/brand';

/**
 * The conversation is held in memory for the current visit only. Whether and how conversations
 * are stored is an open decision (voice or text, provider retention), so nothing is persisted here.
 */
interface Conversation {
  messages: AdvisorMessage[];
  typing: boolean;
  failed: boolean;
  ask: (text: string) => void;
}

const ConversationContext = createContext<Conversation | null>(null);

export function AdvisorConversationProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<AdvisorMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [failed, setFailed] = useState(false);
  const latest = useRef(messages);
  latest.current = messages;

  const value = useMemo<Conversation>(
    () => ({
      messages,
      typing,
      failed,
      ask(text) {
        const question = text.trim();
        if (!question || typing) return;
        const conversation = [...latest.current, { role: 'user' as const, text: question }];
        setMessages(conversation);
        setTyping(true);
        setFailed(false);
        api()
          .askAdvisor(conversation)
          .then((reply) => setMessages((prev) => [...prev, { role: 'advisor', text: reply.text, sources: reply.sources }]))
          .catch(() => setFailed(true))
          .finally(() => setTyping(false));
      },
    }),
    [messages, typing, failed],
  );
  return <ConversationContext.Provider value={value}>{children}</ConversationContext.Provider>;
}

function Chat({ opening, suggestions }: { opening: string; suggestions: string[] }) {
  const conversation = useContext(ConversationContext)!;
  const [draft, setDraft] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const a = strings.advisor;

  useEffect(() => {
    if (conversation.messages.length || conversation.typing) end.current?.scrollIntoView({ block: 'end' });
  }, [conversation.messages.length, conversation.typing]);

  function submit(event: FormEvent) {
    event.preventDefault();
    conversation.ask(draft);
    setDraft('');
  }

  return (
    <>
      <div className="chat-head">
        <div>
          <span className="chat-head__avatar" aria-hidden="true">
            <img src={brand.graphics.ridge} alt="" />
          </span>
          <div className="stack">
            <h1>{a.title}</h1>
            <span className="small muted">{a.privacy}</span>
          </div>
        </div>
      </div>
      <main className="app-main chat">
        <div className="container">
          {opening && <div className="bubble bubble--advisor rise">{opening}</div>}
          {conversation.messages.length === 0 && suggestions.length > 0 && (
            <div className="chips rise">
              {suggestions.map((text) => (
                <button key={text} type="button" className="pill" onClick={() => conversation.ask(text)}>
                  {text}
                </button>
              ))}
            </div>
          )}
          {conversation.messages.map((message, i) =>
            message.role === 'user' ? (
              <div key={i} className="bubble bubble--user rise">
                {message.text}
              </div>
            ) : (
              <div key={i} className="bubble bubble--advisor rise">
                <span className="pre">{message.text}</span>
                {message.sources && message.sources.length > 0 && (
                  <span className="bubble__source">
                    <FileText {...ICON} />
                    {a.source(message.sources.join(' · '))}
                  </span>
                )}
              </div>
            ),
          )}
          {conversation.typing && (
            <div className="typing rise" role="status" aria-label={a.typing}>
              <span className="dot" />
              <span className="dot" style={{ animationDelay: '200ms' }} />
              <span className="dot" style={{ animationDelay: '400ms' }} />
            </div>
          )}
          {conversation.failed && (
            <p className="note note--error" role="alert">
              {a.failed}
            </p>
          )}
          <div ref={end} />
        </div>
      </main>
      <div className="composer">
        <form onSubmit={submit}>
          <label htmlFor="advisor-message" className="sr-only">
            {a.inputLabel}
          </label>
          <input id="advisor-message" type="text" autoComplete="off" placeholder={a.placeholder} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button type="submit" className="icon-btn" aria-label={a.send} disabled={conversation.typing || draft.trim() === ''}>
            <Send {...ICON} />
          </button>
        </form>
      </div>
    </>
  );
}

export function Advisor() {
  const settings = useSettings();
  const a = strings.advisor;

  if (settings.data?.advisorEnabled) {
    return <Chat opening={settings.data.advisorOpeningMessage} suggestions={settings.data.advisorSuggestedQuestions.filter((q) => q.trim() !== '')} />;
  }
  return (
    <Page narrow>
      <PageTitle title={a.title}>
        <p className="muted">{a.privacy}</p>
      </PageTitle>
      {settings.isPending && <Loading />}
      {settings.isError && <LoadError onRetry={() => void settings.refetch()} />}
      {settings.data && (
        <section className="card stack gap-3 start">
          <Tag tone="soon">{a.soonTag}</Tag>
          <h2 className="h3">{a.soonTitle}</h2>
          <p className="muted">{a.soonText}</p>
        </section>
      )}
    </Page>
  );
}
