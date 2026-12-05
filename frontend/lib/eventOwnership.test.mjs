import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const compiled = ts.transpileModule(
	readFileSync(new URL('./eventOwnership.ts', import.meta.url), 'utf8'),
	{
		compilerOptions: { module: ts.ModuleKind.CommonJS },
	}
).outputText;
// Pass the host Error so `instanceof Error` works on errors created in this file.
const context = { exports: {}, Error };
vm.runInNewContext(compiled, context);
const { netidFromEmail, isEventOwner, deleteErrorMessage, isNotFoundError } = context.exports;

await test('netidFromEmail takes the part before the @', () => {
	assert.equal(netidFromEmail('abc123@princeton.edu'), 'abc123');
	assert.equal(netidFromEmail('  abc123@princeton.edu '), 'abc123');
});
await test('netidFromEmail returns undefined when there is no netid', () => {
	assert.equal(netidFromEmail(undefined), undefined);
	assert.equal(netidFromEmail(null), undefined);
	assert.equal(netidFromEmail(''), undefined);
	assert.equal(netidFromEmail('@princeton.edu'), undefined);
});
await test('isEventOwner matches netids, ignoring case', () => {
	assert.equal(isEventOwner('abc123', 'abc123'), true);
	assert.equal(isEventOwner('ABC123', 'abc123'), true);
	assert.equal(isEventOwner('abc123', 'xyz789'), false);
});
await test('isEventOwner is false when the owner or the user is missing', () => {
	assert.equal(isEventOwner(undefined, 'abc123'), false);
	assert.equal(isEventOwner(null, 'abc123'), false);
	assert.equal(isEventOwner('', ''), false);
	assert.equal(isEventOwner('abc123', undefined), false);
	assert.equal(isEventOwner(undefined, undefined), false);
});
await test('deleteErrorMessage explains 403, 404, other errors and unknown values', () => {
	assert.equal(deleteErrorMessage({ status: 403 }), 'You can only delete events you created.');
	assert.equal(
		deleteErrorMessage({ status: 404 }),
		"This event no longer exists or you can't delete it."
	);
	assert.equal(deleteErrorMessage(new Error('Network down')), 'Network down');
	assert.equal(deleteErrorMessage('x'), 'Something went wrong. Please try again.');
	assert.equal(deleteErrorMessage(null), 'Something went wrong. Please try again.');
});
await test('isNotFoundError is true only for a 404', () => {
	assert.equal(isNotFoundError({ status: 404 }), true);
	assert.equal(isNotFoundError({ status: 403 }), false);
	assert.equal(isNotFoundError(new Error('Network down')), false);
	assert.equal(isNotFoundError(null), false);
});
