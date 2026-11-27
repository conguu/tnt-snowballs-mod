import { world, system } from '@minecraft/server';

const PROJECTILE_ID = 'tnt_snowballs:tnt_snowball_projectile';
const activeProjectiles = new Map();

const SPACING = 1.5;
const POWER = 6;
const FIRE = FALSE;
const FUSE_TICKS = 40;

world.afterEvents.entitySpawn.subscribe((event) => {
	const entity = event.entity;
	if (entity.typeId !== PROJECTILE_ID) {
		return;
	}

	activeProjectiles.set(entity.id, {
		entity: entity,
		lastTrailPosition: entity.location,
	});

	const dimension = entity.dimension;
	const position = entity.location;

	const tnt = dimension.spawnEntity('minecraft:tnt', {
		x: position.x,
		y: position.y,
		z: position.z,
	});

	system.runTimeout(() => {
		if (!tnt.isValid) return;

		const location = tnt.location;
		tnt.remove();

		dimension.createExplosion(location, POWER, {
			breaksBlocks: true,
			causesFire: FIRE,
		});
	}, FUSE_TICKS);
});

system.runInterval(() => {
	for (const [id, data] of activeProjectiles) {
		const projectile = data.entity;
		if (!projectile.isValid) {
			activeProjectiles.delete(id);
			continue;
		}

		const currentPosition = projectile.location;
		const previousPosition = data.lastTrailPosition;

		const dx = currentPosition.x - previousPosition.x;
		const dy = currentPosition.y - previousPosition.y;
		const dz = currentPosition.z - previousPosition.z;
		const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

		if (distance >= SPACING) {
			const steps = Math.floor(distance / SPACING);

			for (let i = 1; i <= steps; i++) {
				const progress = (i * SPACING) / distance;

				const tntPosition = {
					x: previousPosition.x + dx * progress,
					y: previousPosition.y + dy * progress,
					z: previousPosition.z + dz * progress,
				};

				const dimension = projectile.dimension;

				const tnt = dimension.spawnEntity('minecraft:tnt', tntPosition);

				system.runTimeout(() => {
					if (!tnt.isValid) return;

					const location = tnt.location;
					tnt.remove();

					dimension.createExplosion(location, POWER, {
						breaksBlocks: true,
						causesFire: FIRE,
					});
				}, FUSE_TICKS);
			}

			const progress = (steps * SPACING) / distance;
			data.lastTrailPosition = {
				x: previousPosition.x + dx * progress,
				y: previousPosition.y + dy * progress,
				z: previousPosition.z + dz * progress,
			};
		}
	}
}, 1);
