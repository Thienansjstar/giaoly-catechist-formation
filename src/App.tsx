import { Hero } from './components/Hero.tsx';
import { useCoordinator, useEvents, usePeople } from './hooks/queries.ts';

/**
 * Stage 2 of the React port. The data layer is wired and proven; the panels,
 * roster, events and modals arrive in Stage 3, which replaces this probe.
 */
export function App() {
  const people = usePeople();
  const events = useEvents();
  const coordinator = useCoordinator();

  return (
    <>
      <Hero />
      <div className="wrap" style={{ textAlign: 'center', paddingBottom: 48 }}>
        {people.isPending && <p className="sub">Loading the roster…</p>}
        {people.isError && (
          <p className="edit-error">
            The roster could not be loaded: {(people.error as Error).message}
          </p>
        )}
        {people.data && (
          <p className="sub">
            {people.data.length} catechists · {events.data?.length ?? 0} training events ·{' '}
            {coordinator.data ? `signed in as ${coordinator.data.email}` : 'signed out'}
          </p>
        )}
      </div>
    </>
  );
}
