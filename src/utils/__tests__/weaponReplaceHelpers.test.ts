import { describe, it, expect } from 'vitest';
import { replaceCustomWeaponPlan } from '../weaponReplaceHelpers';
import type { GoodWeapon } from '../../types';

describe('replaceCustomWeaponPlan', () => {
  it('replaces a custom weapon with an unowned database weapon (idx === -1) without crashing and preserves its negative weaponIndex', () => {
    const plannedItems = [
      {
        type: 'weapon',
        id: 'weapon:-1',
        weaponIndex: -1,
        key: 'custom_weapon_100',
        custom: true,
        customName: 'Future Sword 1',
        customRarity: 5,
        customWeaponType: 'Sword',
        customMaterials: { weaponMat: '?_weapon' },
        current: { level: 1, ascension: 0 },
        desired: { level: 90, ascension: 6 },
        enabled: true,
      },
      {
        type: 'weapon',
        id: 'weapon:-2',
        weaponIndex: -2,
        key: 'custom_weapon_200',
        custom: true,
        customName: 'Future Sword 2',
        customRarity: 5,
        customWeaponType: 'Sword',
        customMaterials: { weaponMat: '?_weapon' },
        current: { level: 40, ascension: 1 },
        desired: { level: 80, ascension: 5 },
        enabled: true,
      },
    ];

    const result = replaceCustomWeaponPlan(
      plannedItems,
      'weapon:-2',
      -1,
      'MistsplitterReforged',
      []
    );

    expect(result).toHaveLength(2);
    // First item untouched
    expect(result[0].key).toBe('custom_weapon_100');
    expect(result[0].weaponIndex).toBe(-1);

    // Second item replaced cleanly without colliding with weapon:-1
    const replaced = result[1];
    expect(replaced.id).toBe('weapon:-2');
    expect(replaced.weaponIndex).toBe(-2);
    expect(replaced.key).toBe('MistsplitterReforged');
    expect(replaced.custom).toBe(false);
    expect(replaced.customName).toBeUndefined();
    expect(replaced.customRarity).toBeUndefined();
    expect(replaced.customWeaponType).toBeUndefined();
    expect(replaced.customMaterials).toBeUndefined();
    expect(replaced.current).toEqual({ level: 40, ascension: 1 });
    expect(replaced.desired).toEqual({ level: 80, ascension: 5 });
  });

  it('links to an unplanned, non-maxed owned copy when selected from All Game Database (idx === -1)', () => {
    const ownedWeapons: GoodWeapon[] = [
      { key: 'FavoniusSword', level: 90, ascension: 6, refinement: 5, location: 'Kazuha' },
      { key: 'FavoniusSword', level: 50, ascension: 2, refinement: 2, location: 'Xingqiu' },
      { key: 'FavoniusSword', level: 20, ascension: 0, refinement: 1, location: '' },
    ];

    const plannedItems = [
      {
        type: 'weapon',
        id: 'weapon:-1',
        weaponIndex: -1,
        key: 'custom_weapon_123',
        custom: true,
        customName: 'Placeholder Sword',
        customRarity: 4,
        customWeaponType: 'Sword',
        current: { level: 1, ascension: 0 },
        desired: { level: 40, ascension: 1 },
        enabled: true,
      },
    ];

    const result = replaceCustomWeaponPlan(
      plannedItems,
      'weapon:-1',
      -1,
      'FavoniusSword',
      ownedWeapons
    );

    const replaced = result[0];
    // Should skip Lv 90 maxed index 0 and pick highest-progress non-maxed index 1
    expect(replaced.weaponIndex).toBe(1);
    expect(replaced.id).toBe('weapon:1');
    expect(replaced.key).toBe('FavoniusSword');
    expect(replaced.custom).toBe(false);
    expect(replaced.current).toEqual({ level: 50, ascension: 2 });
    // Desired should clamp upward to match current
    expect(replaced.desired).toEqual({ level: 50, ascension: 2 });
  });

  it('does not hijack already-planned or Lv 90 maxed owned copies', () => {
    const ownedWeapons: GoodWeapon[] = [
      { key: 'FavoniusSword', level: 90, ascension: 6, refinement: 5, location: 'Kazuha' },
      { key: 'FavoniusSword', level: 40, ascension: 1, refinement: 1, location: '' },
    ];

    const plannedItems = [
      {
        type: 'weapon',
        id: 'weapon:1',
        weaponIndex: 1,
        key: 'FavoniusSword',
        current: { level: 40, ascension: 1 },
        desired: { level: 90, ascension: 6 },
        enabled: true,
      },
      {
        type: 'weapon',
        id: 'weapon:-1',
        weaponIndex: -1,
        key: 'custom_weapon_456',
        custom: true,
        customName: 'Another Favonius',
        customRarity: 4,
        customWeaponType: 'Sword',
        current: { level: 1, ascension: 0 },
        desired: { level: 90, ascension: 6 },
        enabled: true,
      },
    ];

    const result = replaceCustomWeaponPlan(
      plannedItems,
      'weapon:-1',
      -1,
      'FavoniusSword',
      ownedWeapons
    );

    const replaced = result[1];
    expect(replaced.weaponIndex).toBe(-1);
    expect(replaced.id).toBe('weapon:-1');
    expect(replaced.key).toBe('FavoniusSword');
    expect(replaced.custom).toBe(false);
    expect(replaced.current).toEqual({ level: 1, ascension: 0 });
    expect(replaced.desired).toEqual({ level: 90, ascension: 6 });
  });

  it('links directly to the specified owned weapon when selectedIdx >= 0', () => {
    const ownedWeapons: GoodWeapon[] = [
      { key: 'AquilaFavonia', level: 70, ascension: 4, refinement: 1, location: 'Bennett' },
    ];

    const plannedItems = [
      {
        type: 'weapon',
        id: 'weapon:-1',
        weaponIndex: -1,
        key: 'custom_weapon_789',
        custom: true,
        customName: 'Bennett Sword',
        customRarity: 5,
        customWeaponType: 'Sword',
        current: { level: 1, ascension: 0 },
        desired: { level: 90, ascension: 6 },
        enabled: true,
      },
    ];

    const result = replaceCustomWeaponPlan(
      plannedItems,
      'weapon:-1',
      0,
      'AquilaFavonia',
      ownedWeapons
    );

    expect(result[0].weaponIndex).toBe(0);
    expect(result[0].id).toBe('weapon:0');
    expect(result[0].key).toBe('AquilaFavonia');
    expect(result[0].custom).toBe(false);
    expect(result[0].current).toEqual({ level: 70, ascension: 4 });
    expect(result[0].desired).toEqual({ level: 90, ascension: 6 });
  });

  it('returns the item unchanged if neither an owned weapon nor a key is provided', () => {
    const plannedItems = [
      {
        type: 'weapon',
        id: 'weapon:-1',
        weaponIndex: -1,
        key: 'custom_weapon_999',
        custom: true,
        current: { level: 1, ascension: 0 },
        desired: { level: 90, ascension: 6 },
      },
    ];

    const result = replaceCustomWeaponPlan(plannedItems, 'weapon:-1', -1, undefined, []);
    expect(result[0]).toEqual(plannedItems[0]);
  });
});
