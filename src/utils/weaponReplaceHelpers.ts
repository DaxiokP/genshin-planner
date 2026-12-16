import type { GoodWeapon } from '../types';

const normalizeWeaponKey = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, '');

const getWeaponPlanId = (item: any) => item.id || `weapon:${item.weaponIndex}`;

/**
 * Replaces a planned custom weapon item with an existing game weapon.
 *
 * Handles both explicit owned indices (`selectedIdx >= 0`) and database selections
 * (`selectedIdx === -1`, `selectedKey` provided — e.g. from WeaponSelectionModal's
 * "All Game Database" view in replaceMode). When `selectedIdx < 0`, links to an
 * unplanned, non-maxed owned copy if one exists; otherwise preserves a unique
 * negative `weaponIndex` so multiple unowned/custom weapons never collide.
 */
export function replaceCustomWeaponPlan(
  plannedItems: any[],
  replaceTargetId: string,
  selectedIdx: number,
  selectedKey: string | undefined,
  ownedWeapons: GoodWeapon[]
): any[] {
  return plannedItems.map(p => {
    if (p.type !== 'weapon' || getWeaponPlanId(p) !== replaceTargetId) {
      return p;
    }

    let existingWeapon: GoodWeapon | undefined;
    let matchedOwnedIndex: number | null = null;

    if (selectedIdx >= 0 && selectedIdx < ownedWeapons.length) {
      existingWeapon = ownedWeapons[selectedIdx];
      matchedOwnedIndex = selectedIdx;
    } else if (selectedKey) {
      const plannedOwnedIndices = new Set(
        plannedItems
          .filter(
            item =>
              item.type === 'weapon' &&
              getWeaponPlanId(item) !== replaceTargetId &&
              typeof item.weaponIndex === 'number' &&
              item.weaponIndex >= 0
          )
          .map(item => item.weaponIndex)
      );

      const normKey = normalizeWeaponKey(selectedKey);
      const candidates = ownedWeapons
        .map((w, idx) => ({ w, idx }))
        .filter(
          ({ w, idx }) =>
            normalizeWeaponKey(w.key) === normKey &&
            !plannedOwnedIndices.has(idx) &&
            !(w.level >= 90 && w.ascension >= 6)
        );

      if (candidates.length > 0) {
        candidates.sort(
          (a, b) => (b.w.level * 10 + b.w.ascension) - (a.w.level * 10 + a.w.ascension)
        );
        existingWeapon = candidates[0].w;
        matchedOwnedIndex = candidates[0].idx;
      }
    }

    const resolvedKey = existingWeapon?.key || selectedKey;
    if (!resolvedKey) {
      return p;
    }

    let resolvedWeaponIndex: number;
    if (matchedOwnedIndex !== null) {
      resolvedWeaponIndex = matchedOwnedIndex;
    } else {
      const otherNegativeIndices = new Set(
        plannedItems
          .filter(
            item =>
              item.type === 'weapon' &&
              getWeaponPlanId(item) !== replaceTargetId &&
              typeof item.weaponIndex === 'number' &&
              item.weaponIndex < 0
          )
          .map(item => item.weaponIndex)
      );

      if (
        typeof p.weaponIndex === 'number' &&
        p.weaponIndex < 0 &&
        !otherNegativeIndices.has(p.weaponIndex)
      ) {
        resolvedWeaponIndex = p.weaponIndex;
      } else {
        resolvedWeaponIndex =
          otherNegativeIndices.size > 0
            ? Math.min(...Array.from(otherNegativeIndices)) - 1
            : -1;
      }
    }

    const currentLevel = existingWeapon ? (existingWeapon.level || 1) : (p.current?.level || 1);
    const currentAscension = existingWeapon ? (existingWeapon.ascension || 0) : (p.current?.ascension || 0);

    const desiredLevel = Math.max(p.desired?.level || 90, currentLevel);
    const desiredAscension = Math.max(p.desired?.ascension || 6, currentAscension);

    return {
      ...p,
      id: `weapon:${resolvedWeaponIndex}`,
      key: resolvedKey,
      weaponIndex: resolvedWeaponIndex,
      custom: false,
      customName: undefined,
      customRarity: undefined,
      customWeaponType: undefined,
      customMaterials: undefined,
      current: {
        level: currentLevel,
        ascension: currentAscension,
      },
      desired: {
        level: desiredLevel,
        ascension: desiredAscension,
      },
    };
  });
}
