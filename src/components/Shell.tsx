import { BookOpen, CalendarDays, House, Mountain, Settings, User, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useMe } from '../auth/AuthProvider';
import { strings } from '../content/strings';
import { isParticipant, isStaff, type Role } from '../data/types';
import { DEMO_MODE } from '../lib/env';
import { brand } from '../theme/brand';
import { AdvisorIcon, ICON } from './ui';

interface NavItem {
  to: string;
  /** Label in the desktop header. */
  label: string;
  /** Shorter label in the mobile tab bar. */
  short: string;
  icon: LucideIcon | typeof AdvisorIcon;
  /** Paths that also belong to this item. */
  also?: string[];
}

const n = strings.nav;
const HOME: NavItem = { to: '/', label: n.home, short: n.home, icon: House };
const JOURNEY: NavItem = { to: '/journal', label: n.journey, short: n.journeyShort, icon: Mountain };
const SESSIONS: NavItem = { to: '/sessions', label: n.sessions, short: n.sessions, icon: CalendarDays };
const MATERIALS: NavItem = { to: '/materials', label: n.materials, short: n.materialsShort, icon: BookOpen };
const ADVISOR: NavItem = { to: '/advisor', label: n.advisor, short: n.advisorShort, icon: AdvisorIcon };
const ADMIN: NavItem = { to: '/admin', label: n.admin, short: n.adminShort, icon: Settings };
const PROFILE: NavItem = { to: '/profile', label: n.profile, short: n.profile, icon: User, also: ['/project'] };

/** Desktop header links. The profile is reached through the avatar. */
function desktopNav(role: Role | null): NavItem[] {
  if (isParticipant(role)) return [HOME, JOURNEY, SESSIONS, MATERIALS, ADVISOR];
  if (isStaff(role)) return [HOME, SESSIONS, MATERIALS, ADMIN];
  return [HOME, SESSIONS, MATERIALS];
}

/** Mobile tab bar: five tabs at most. Participants reach the sessions from the home and journey screens. */
function mobileNav(role: Role | null): NavItem[] {
  if (isParticipant(role)) return [HOME, JOURNEY, MATERIALS, ADVISOR, PROFILE];
  if (isStaff(role)) return [HOME, SESSIONS, MATERIALS, ADMIN, PROFILE];
  return [HOME, SESSIONS, MATERIALS, PROFILE];
}

function isCurrent(item: NavItem, pathname: string): boolean {
  if (item.to === '/') return pathname === '/';
  return [item.to, ...(item.also ?? [])].some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

/** On mobile the sessions have no tab of their own for participants, so they light up the home tab. */
function currentIndex(items: NavItem[], pathname: string): number {
  const index = items.findIndex((item) => isCurrent(item, pathname));
  return index === -1 && pathname.startsWith('/sessions') ? 0 : index;
}

function Header() {
  const me = useMe();
  const { pathname } = useLocation();
  const items = desktopNav(me.role);
  const current = items.findIndex((item) => isCurrent(item, pathname));
  const initial = me.displayName.replace(/^[^\p{L}]+/u, '').charAt(0) || me.email.charAt(0).toUpperCase();
  return (
    <header className="topbar">
      <div className="topbar__inner">
        <Link className="lockup" to="/" aria-label={strings.common.homeLink}>
          <img className="lockup__programme" src={brand.logos.color} alt={brand.logoAlt} />
          <span className="lockup__divider" aria-hidden="true" />
          <img className="lockup__client" src={brand.logos.client} alt={brand.clientLogoAlt} />
        </Link>
        <nav className="topnav" aria-label={strings.nav.aria}>
          {items.map((item, i) => (
            <Link key={item.to} to={item.to} aria-current={i === current ? 'page' : undefined}>
              <item.icon {...ICON} />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="topbar__tools">
          <Link className="avatar" to="/profile" aria-label={strings.nav.profile} aria-current={pathname === '/profile' ? 'page' : undefined}>
            {initial}
          </Link>
        </div>
        <img className="topbar__client" src={brand.logos.client} alt={brand.clientLogoAlt} />
      </div>
    </header>
  );
}

function TabBar() {
  const { role } = useMe();
  const { pathname } = useLocation();
  const items = mobileNav(role);
  const current = currentIndex(items, pathname);
  return (
    <nav className="tabbar" aria-label={strings.nav.aria}>
      {items.map((item, i) => (
        <Link key={item.to} to={item.to} className="tab" aria-current={i === current ? 'page' : undefined}>
          <item.icon {...ICON} />
          {item.short}
        </Link>
      ))}
    </nav>
  );
}

export function DemoStrip() {
  return DEMO_MODE ? <div className="demo-strip">{strings.demo.banner}</div> : null;
}

/** The desktop footer, placed at the end of a screen's scrolling area. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <img src={brand.logos.client} alt={brand.clientLogoAlt} />
        <span>{brand.footerLine}</span>
      </div>
    </footer>
  );
}

/**
 * A screen's scrolling area: the content column and, on desktop, the footer.
 * `narrow` is for focused flows and reading screens.
 */
export function Page({ children, narrow = false, footer = true, className }: { children: ReactNode; narrow?: boolean; footer?: boolean; className?: string }) {
  return (
    <main className={`app-main${className ? ` ${className}` : ''}`}>
      <div className={`container${narrow ? ' container--narrow' : ''}`}>{children}</div>
      {footer && <SiteFooter />}
    </main>
  );
}

/**
 * The frame of every signed-in screen: header, the screen itself, and on mobile the tab bar.
 * Focused flows (questionnaire, leadership map, reflection, export) omit the tab bar.
 * A screen that draws its own header on mobile (the advisor) hides the logo bar there.
 */
export function Shell({ tabs = false, ownMobileHeader = false }: { tabs?: boolean; ownMobileHeader?: boolean }) {
  return (
    <div className={`app${ownMobileHeader ? ' app--own-mobile-header' : ''}`}>
      <DemoStrip />
      <Header />
      <Outlet />
      {tabs && <TabBar />}
    </div>
  );
}
