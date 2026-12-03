/**
 * @overview Drag-to-create on the Week and Day time grids (CALR-34).
 *
 * Mouse-down on an empty slot starts a selection; dragging extends it in 15-minute steps; mouse-up
 * hands the range to `onCreateRange`, which opens the create modal pre-filled. A press that moves
 * less than ~10px counts as a click and yields a one-hour range starting at the clicked slot.
 * Esc while dragging cancels. Presses on event cards never start a selection.
 *
 * Copyright © 2021-2026 Hoagie Club and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree or at https://github.com/HoagieClub/calendar/blob/main/LICENSE.
 *
 * Permission is granted under the MIT License to use, copy, modify, merge, publish, distribute, sublicense,
 * and/or sell copies of the software. This software is provided "as-is", without warranty of any kind.
 */

'use client';

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';

export const SNAP_MINUTES = 15;
/** Pointer travel (px) below which a press counts as a plain click, not a drag. */
export const CLICK_THRESHOLD_PX = 10;
const CLICK_DURATION_MINUTES = 60;
const MINUTES_PER_DAY = 24 * 60;

export type CreateRangeHandler = (start: Date, end: Date) => void;

/** The live selection while dragging, in minutes from midnight of the column's day. */
export interface GridSelection {
	dayIndex: number;
	startMin: number;
	endMin: number;
}

interface DragState {
	day: Date;
	dayIndex: number;
	column: HTMLElement;
	anchorMin: number;
	startX: number;
	startY: number;
	dragging: boolean;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Snap two raw minute positions to a quarter-hour range that is at least one step long. */
export function snapRange(a: number, b: number): { startMin: number; endMin: number } {
	let startMin = Math.floor(Math.min(a, b) / SNAP_MINUTES) * SNAP_MINUTES;
	let endMin = Math.ceil(Math.max(a, b) / SNAP_MINUTES) * SNAP_MINUTES;
	if (endMin <= startMin) {
		endMin = startMin + SNAP_MINUTES;
	}
	if (endMin > MINUTES_PER_DAY) {
		endMin = MINUTES_PER_DAY;
		startMin = Math.min(startMin, endMin - SNAP_MINUTES);
	}
	return { startMin, endMin };
}

/** Local `Date` for `minutes` past midnight of `day`. 1440 rolls over to next-day midnight. */
export function atMinutes(day: Date, minutes: number): Date {
	return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes, 0, 0);
}

function formatMinutes(minutes: number): string {
	const h = Math.floor(minutes / 60) % 24;
	const m = minutes % 60;
	const suffix = h >= 12 ? 'PM' : 'AM';
	const hour = h % 12 === 0 ? 12 : h % 12;
	return m === 0 ? `${hour} ${suffix}` : `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatSelection(startMin: number, endMin: number): string {
	return `${formatMinutes(startMin)} – ${formatMinutes(endMin)}`;
}

/**
 * Wire one or more day columns of a time grid for drag-to-create.
 *
 * Call `beginSelection` from each day column's `onMouseDown`. The column element must be the
 * event's `currentTarget`, and its top edge must line up with midnight. Presses whose target is a
 * descendant (an event card, an overflow pill) are ignored, so cards keep their own click handling.
 */
export function useGridSelection({
	hourHeight,
	onCreateRange,
}: {
	hourHeight: number;
	onCreateRange?: CreateRangeHandler;
}) {
	const [selection, setSelection] = useState<GridSelection | null>(null);
	const dragRef = useRef<DragState | null>(null);
	const detachRef = useRef<(() => void) | null>(null);

	// Drop window listeners if the view unmounts mid-drag (e.g. switching to Month).
	useEffect(() => () => detachRef.current?.(), []);

	function minutesAt(column: HTMLElement, clientY: number): number {
		// The column's rect moves with scroll, so this stays correct if the grid scrolls mid-drag.
		const y = clientY - column.getBoundingClientRect().top;
		return clamp((y / hourHeight) * 60, 0, MINUTES_PER_DAY);
	}

	function beginSelection(e: ReactMouseEvent<HTMLElement>, day: Date, dayIndex: number) {
		if (!onCreateRange || e.button !== 0 || e.target !== e.currentTarget) {
			return;
		}
		// Stop the browser from starting a text selection while dragging.
		e.preventDefault();
		detachRef.current?.();

		const column = e.currentTarget;
		dragRef.current = {
			day,
			dayIndex,
			column,
			anchorMin: minutesAt(column, e.clientY),
			startX: e.clientX,
			startY: e.clientY,
			dragging: false,
		};

		const onMove = (ev: MouseEvent) => {
			const drag = dragRef.current;
			if (!drag) return;
			if (
				!drag.dragging &&
				Math.hypot(ev.clientX - drag.startX, ev.clientY - drag.startY) < CLICK_THRESHOLD_PX
			) {
				return;
			}
			drag.dragging = true;
			const { startMin, endMin } = snapRange(
				drag.anchorMin,
				minutesAt(drag.column, ev.clientY)
			);
			setSelection({ dayIndex: drag.dayIndex, startMin, endMin });
		};

		const onUp = (ev: MouseEvent) => {
			const drag = dragRef.current;
			detach();
			if (!drag) return;
			let startMin: number;
			let endMin: number;
			if (drag.dragging) {
				({ startMin, endMin } = snapRange(
					drag.anchorMin,
					minutesAt(drag.column, ev.clientY)
				));
			} else {
				startMin = Math.floor(drag.anchorMin / SNAP_MINUTES) * SNAP_MINUTES;
				endMin = startMin + CLICK_DURATION_MINUTES;
			}
			onCreateRange(atMinutes(drag.day, startMin), atMinutes(drag.day, endMin));
		};

		const onKey = (ev: KeyboardEvent) => {
			if (ev.key === 'Escape') {
				detach();
			}
		};

		function detach() {
			window.removeEventListener('mousemove', onMove);
			window.removeEventListener('mouseup', onUp);
			window.removeEventListener('keydown', onKey);
			dragRef.current = null;
			detachRef.current = null;
			setSelection(null);
		}

		window.addEventListener('mousemove', onMove);
		window.addEventListener('mouseup', onUp);
		window.addEventListener('keydown', onKey);
		detachRef.current = detach;
	}

	return { selection, beginSelection };
}

/** The translucent block drawn under the pointer while dragging, labelled with its time range. */
export function SelectionGhost({
	selection,
	hourHeight,
}: {
	selection: GridSelection;
	hourHeight: number;
}) {
	const top = (selection.startMin / 60) * hourHeight;
	const height = ((selection.endMin - selection.startMin) / 60) * hourHeight;
	return (
		<div
			aria-hidden='true'
			style={{
				position: 'absolute',
				top: top + 1,
				left: 2,
				right: 2,
				height: Math.max(height - 2, 4),
				background: 'rgba(30, 167, 174, 0.18)',
				border: '1px solid #1EA7AE',
				borderLeftWidth: 3,
				borderRadius: 4,
				padding: '2px 6px',
				boxSizing: 'border-box',
				fontSize: 11,
				fontWeight: 600,
				color: '#0F5156',
				whiteSpace: 'nowrap',
				overflow: 'hidden',
				pointerEvents: 'none',
				zIndex: 6,
				userSelect: 'none',
			}}
		>
			{formatSelection(selection.startMin, selection.endMin)}
		</div>
	);
}
