export type Role = 'participant' | 'ngg_facilitator' | 'maccabi_learning' | 'mentor';
export type Round = 'start' | 'end';
export type SessionStatus = 'scheduled' | 'completed';
export type QuestionKind = 'open' | 'north_star';

export interface Me {
  userId: string;
  email: string;
  displayName: string;
  /** null when the signed-in user is not a member of the Pisga app. */
  role: Role | null;
}

export interface Gate {
  number: number;
  title: string;
}

export interface Speaker {
  id: string;
  name: string;
  sortOrder: number;
}

export interface Material {
  id: string;
  sessionNumber: number;
  title: string;
  /** "file": stored in the materials bucket. "link": an external https address. */
  source: 'file' | 'link';
  /** Set for files only. */
  storagePath: string | null;
  fileExt: string | null;
  /** Set for links only. */
  url: string | null;
  /** Participants and mentors see published materials only. */
  published: boolean;
  sortOrder: number;
}

export interface Session {
  number: number;
  title: string | null;
  date: string | null;
  location: string | null;
  gateNumber: number | null;
  description: string | null;
  status: SessionStatus;
  speakers: Speaker[];
  materials: Material[];
}

export interface SessionInput {
  title: string | null;
  date: string | null;
  location: string | null;
  gateNumber: number | null;
  description: string | null;
  status: SessionStatus;
  speakers: string[];
}

export interface Settings {
  mappingPublished: boolean;
  /** Title and subtitle of the questionnaire, shown on its opening screen. */
  mappingTitle: string;
  mappingSubtitle: string;
  /** Instructions shown before the statements. */
  mappingIntro: string;
  /** Instructions for the closing round. Empty: the opening round's instructions are used. */
  mappingIntroEnd: string;
  /** Closing question 1: the participant chooses two gates. */
  mappingFocusQuestion: string;
  /** Closing question 2: free text. */
  mappingOpenQuestion: string;
  advisorEnabled: boolean;
  advisorOpeningMessage: string;
  advisorSuggestedQuestions: string[];
}

export interface MappingStatement {
  id: string;
  gateNumber: number;
  sortOrder: number;
  /** Name of the skill the statement measures. Not shown while the participant answers. */
  title: string;
  body: string;
}

export interface MappingResponse {
  round: Round;
  statementId: string;
  score: number;
}

export interface MappingData {
  responses: MappingResponse[];
  openAnswers: Partial<Record<Round, string>>;
  /** The gates chosen in the closing question, by gate number. Two when the round is complete. */
  focusGates: Partial<Record<Round, number[]>>;
  completedAt: Partial<Record<Round, string>>;
}

export interface JournalQuestion {
  id: string;
  sessionNumber: number;
  sortOrder: number;
  body: string;
  kind: QuestionKind;
}

export interface JournalEntry {
  questionId: string;
  body: string;
}

export interface NorthStarVersion {
  sessionNumber: number;
  body: string;
}

export interface AdvisorMessage {
  role: 'user' | 'advisor';
  text: string;
  /** Source titles the answer is grounded in. Empty when the advisor had no grounded answer. */
  sources?: string[];
}

export interface AdvisorReply {
  text: string;
  sources: string[];
}

export const STAFF_ROLES: Role[] = ['ngg_facilitator', 'maccabi_learning'];
export const isStaff = (role: Role | null | undefined): boolean => !!role && STAFF_ROLES.includes(role);
export const isParticipant = (role: Role | null | undefined): boolean => role === 'participant';
