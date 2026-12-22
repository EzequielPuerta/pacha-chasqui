import { error } from '@sveltejs/kit';
import type { AssetRef } from '@pacha-cms/core';
import type { RoutesDeps, User } from './deps.js';

/** Who may do what: signed in, an administrator, someone who may publish. */
export function guards(deps: RoutesDeps) {
	const { assets, t } = deps;

	function requireUser(locals: App.Locals): User {
		const user = (locals as { user?: User | null }).user;
		if (!user) error(401, t('errors.notAuthenticated'));
		return user;
	}
	const isAdmin = (user: User) => deps.can(user, deps.permissions.admin);
	async function requirePublisher(locals: App.Locals) {
		const user = requireUser(locals);
		const admin = await isAdmin(user);
		if (!admin && !(await deps.can(user, deps.permissions.publish)))
			error(403, t('errors.notAllowedToPublish'));
		return { user, admin };
	}
	/** An administrator publishes anything; everyone else, what they are offered to pick (their own). */
	async function mayPublish(user: User, admin: boolean, ref: AssetRef) {
		if (admin) return true;
		return ((await assets.options(user))[ref.kind] ?? []).some((item) => item.id === ref.id);
	}

	const label = (kind: string) => {
		const declared = assets.kind(kind)?.label;
		return declared === undefined ? kind : deps.text(declared);
	};

	return { requireUser, isAdmin, requirePublisher, mayPublish, label };
}

export type Guards = ReturnType<typeof guards>;
