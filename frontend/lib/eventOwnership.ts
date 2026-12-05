/**
 * @overview Helpers for deciding who owns a calendar event and explaining failed deletes.
 *
 * Kept free of runtime imports so `lib/eventOwnership.test.mjs` can load it with plain Node.
 *
 * Copyright © 2021-2026 Hoagie Club and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree or at https://github.com/HoagieClub/calendar/blob/main/LICENSE.
 *
 * Permission is granted under the MIT License to use, copy, modify, merge, publish, distribute, sublicense,
 * and/or sell copies of the software. This software is provided "as-is", without warranty of any kind.
 */

/**
 * The netid in an email address: the part before the '@'. The backend auth bridge builds a
 * user's username the same way, so this matches an event's `owner_netid`.
 */
export function netidFromEmail(email?: string | null): string | undefined {
	const localPart = email?.trim().split('@')[0]?.trim();
	return localPart ? localPart : undefined;
}

/** True only when both netids are present and match (ignoring case and surrounding spaces). */
export function isEventOwner(
	ownerNetid: string | undefined | null,
	currentUserNetid: string | undefined | null
): boolean {
	const owner = ownerNetid?.trim().toLowerCase();
	const user = currentUserNetid?.trim().toLowerCase();
	return Boolean(owner) && Boolean(user) && owner === user;
}

/** The HTTP status on a failed request's error, if it has one. */
function errorStatus(error: unknown): unknown {
	return error && typeof error === 'object' && 'status' in error
		? (error as { status: unknown }).status
		: undefined;
}

/**
 * True when a delete failed with 404: the event may already be gone (e.g. deleted in another
 * tab), so the calendar should refetch instead of keep showing it.
 */
export function isNotFoundError(error: unknown): boolean {
	return errorStatus(error) === 404;
}

/** A message to show the user when deleting an event fails. */
export function deleteErrorMessage(error: unknown): string {
	const status = errorStatus(error);
	if (status === 403) {
		return 'You can only delete events you created.';
	}
	if (status === 404) {
		return "This event no longer exists or you can't delete it.";
	}
	if (error instanceof Error && error.message) {
		return error.message;
	}
	return 'Something went wrong. Please try again.';
}
