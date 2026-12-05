import CalendarPage from '@/components/calendarPage';
import { auth0 } from '@/lib/auth0';
import { netidFromEmail } from '@/lib/eventOwnership';

export default async function Page() {
	// Used to show Delete only on the signed-in user's own events.
	const session = await auth0.getSession();
	return <CalendarPage currentUserNetid={netidFromEmail(session?.user?.email)} />;
}
