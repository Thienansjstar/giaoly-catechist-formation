import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';

import { Hero } from './components/Hero.tsx';
import { FormationPath } from './components/FormationPath.tsx';
import { StageCard } from './components/StageCard.tsx';
import { TAB_DEFS, type TabKey } from './components/tabs.ts';
import { CoordinatorBar, FatalError, Footer, Toast } from './components/Chrome.tsx';
import {
  BeingPanel,
  KnowingPanel,
  ResponsibilitiesPanel,
  ServingPanel,
} from './components/panels/FormationPanels.tsx';
import { RosterPanel } from './components/RosterTable.tsx';
import { EventsPanel } from './components/EventsPanel.tsx';
// Lazy, because none of the five is needed to paint the page -- they only
// appear once something is clicked. Together they are a large slice of the
// bundle, and most visitors read the formation content and never open one.
const PersonModal = lazy(() =>
  import('./components/modals/PersonModal.tsx').then((m) => ({ default: m.PersonModal })));
const AuthModal = lazy(() =>
  import('./components/modals/AuthModal.tsx').then((m) => ({ default: m.AuthModal })));
const EventModal = lazy(() =>
  import('./components/modals/EventModal.tsx').then((m) => ({ default: m.EventModal })));
const ConfirmDeleteEvent = lazy(() =>
  import('./components/modals/EventModal.tsx').then((m) => ({ default: m.ConfirmDeleteEvent })));
const DirectoryModal = lazy(() =>
  import('./components/modals/DirectoryModal.tsx').then((m) => ({ default: m.DirectoryModal })));
const AddPersonModal = lazy(() =>
  import('./components/modals/AddPersonModal.tsx').then((m) => ({ default: m.AddPersonModal })));

import type { AuthMode } from './components/modals/AuthModal.tsx';

import { FRAMEWORK, frameworkFor } from './data/framework.ts';
import { isTechAdmin as checkTechAdmin } from './domain/roles.ts';
import { hasStandards } from './domain/standards.ts';
import { onAuthChange, signOut } from './api/auth.ts';
import {
  useCoordinator,
  useEvents,
  usePeople,
  useSetStandardsSigned,
} from './hooks/queries.ts';
import type { Person, TrainingEvent } from './domain/types.ts';

const FIRST_ROLE = FRAMEWORK[0]?.role ?? '';

export function App() {
  const people = usePeople();
  const events = useEvents();
  const coordinatorQuery = useCoordinator();
  const coordinator = coordinatorQuery.data ?? null;

  const [selectedRole, setSelectedRole] = useState(FIRST_ROLE);
  const [activeTab, setActiveTab] = useState<TabKey>(TAB_DEFS[0].key);

  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [addPersonOpen, setAddPersonOpen] = useState(false);
  const [openPersonId, setOpenPersonId] = useState<string | null>(null);
  const [openEventId, setOpenEventId] = useState<string | null>(null);
  const [eventPendingDelete, setEventPendingDelete] = useState<TrainingEvent | null>(null);
  const [standardsPendingFor, setStandardsPendingFor] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const showToast = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  // A password-recovery link brings the user back with a recovery session;
  // that is the only moment the "set a new password" form should appear.
  useEffect(
    () =>
      onAuthChange((event) => {
        if (event === 'PASSWORD_RECOVERY') setAuthMode('newPassword');
      }),
    [],
  );

  const setStandards = useSetStandardsSigned();
  const allPeople = people.data ?? [];
  const allEvents = events.data ?? [];

  // Read live from the cache so an open modal reflects the latest fetch
  // rather than a snapshot taken when it opened.
  const openPerson = allPeople.find((p) => p.id === openPersonId) ?? null;
  const openEvent = allEvents.find((e) => e.id === openEventId) ?? null;

  const framework = frameworkFor(selectedRole) ?? FRAMEWORK[0];
  const unrestricted = Boolean(coordinator?.unrestricted);
  const techAdmin = checkTechAdmin(coordinator);

  const selectRole = (role: string) => {
    setSelectedRole(role);
    document.querySelector('.stage-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleStandards = (person: Person) => {
    setStandardsPendingFor(person.id);
    setStandards.mutate(
      { personId: person.id, signed: !hasStandards(person), events: allEvents },
      {
        onSuccess: () =>
          showToast(
            `${person.fullName}: Standards of Conduct ${
              hasStandards(person) ? 'cleared' : 'marked signed'
            }.`,
          ),
        onError: (e: unknown) => showToast(`Could not save: ${(e as Error).message}`),
        onSettled: () => setStandardsPendingFor(null),
      },
    );
  };

  if (!framework) return null;

  const rosterForRole = allPeople.filter((p) => p.roles.includes(framework.role));

  const panel = () => {
    switch (activeTab) {
      case 'responsibilities':
        return <ResponsibilitiesPanel role={framework} />;
      case 'being':
        return <BeingPanel role={framework} />;
      case 'knowing':
        return <KnowingPanel role={framework} />;
      case 'serving':
        return <ServingPanel role={framework} />;
      case 'roster':
        return (
          <RosterPanel
            roleName={framework.role}
            people={rosterForRole}
            canManageStandards={unrestricted}
            pendingStandardsFor={standardsPendingFor}
            onOpenPerson={(p) => setOpenPersonId(p.id)}
            onToggleStandards={toggleStandards}
          />
        );
      case 'events':
        return (
          <EventsPanel
            events={allEvents}
            people={allPeople}
            canManage={unrestricted}
            onOpenEvent={(e) => setOpenEventId(e.id)}
            onToast={showToast}
          />
        );
    }
  };

  return (
    <>
      <FatalError
        message={
          people.isError
            ? 'The roster could not be loaded right now. This is a connection problem, not missing data — please reload in a moment.'
            : null
        }
      />

      <CoordinatorBar
        coordinator={coordinator}
        onLogin={() => setAuthMode('signin')}
        onLogout={() => {
          const email = coordinator?.email;
          void signOut().then(() => showToast(`Logged out${email ? ` (${email})` : ''}`));
        }}
      />

      <Hero />
      <FormationPath
        selectedRole={selectedRole}
        onSelectRole={selectRole}
        onOpenDirectory={() => setDirectoryOpen(true)}
      />
      <StageCard role={framework} activeTab={activeTab} onSelectTab={setActiveTab}>
        {people.isPending && activeTab === 'roster' ? (
          <div className="roster-empty">Loading the roster…</div>
        ) : (
          panel()
        )}
      </StageCard>
      <Footer />

      {/* No fallback: a modal chunk loads in milliseconds on any connection
          that already fetched the page, and a flash of spinner behind the
          overlay is worse than nothing. */}
      <Suspense fallback={null}>
      {directoryOpen && (
        <DirectoryModal
          people={allPeople}
          events={allEvents}
          coordinator={coordinator}
          isTechAdmin={techAdmin}
          onClose={() => setDirectoryOpen(false)}
          onOpenPerson={(p) => setOpenPersonId(p.id)}
          onAddPerson={() => setAddPersonOpen(true)}
          onToast={showToast}
        />
      )}

      {addPersonOpen && (
        <AddPersonModal
          people={allPeople}
          events={allEvents}
          onClose={() => setAddPersonOpen(false)}
          onToast={showToast}
        />
      )}

      {openPerson && (
        // Keyed so edit state resets between records rather than leaking.
        <PersonModal
          key={openPerson.id}
          person={openPerson}
          coordinator={coordinator}
          people={allPeople}
          events={allEvents}
          onClose={() => setOpenPersonId(null)}
          onRequestSignIn={() => setAuthMode('signin')}
          onToast={showToast}
        />
      )}

      {openEvent && (
        <EventModal
          event={openEvent}
          people={allPeople}
          canManage={unrestricted}
          onClose={() => setOpenEventId(null)}
          onToast={showToast}
          onConfirmDelete={setEventPendingDelete}
        />
      )}

      {eventPendingDelete && (
        <ConfirmDeleteEvent
          event={eventPendingDelete}
          onCancel={() => setEventPendingDelete(null)}
          onDone={() => {
            setEventPendingDelete(null);
            setOpenEventId(null);
          }}
          onToast={showToast}
        />
      )}

      {authMode && (
        <AuthModal
          mode={authMode}
          onModeChange={setAuthMode}
          onClose={() => setAuthMode(null)}
          onToast={showToast}
        />
      )}
      </Suspense>

      <Toast message={toast} />
    </>
  );
}
