import { describe, expect, it } from 'vitest';
import type { PoolMon } from './formatData';
import { checkTeam, isMega, lineupExport, matchSpecies, parseExport } from './team';

const mon = (id: string, name: string, base = id): PoolMon => ({ id, name, base, types: [], bucket: 'Mid', usage: 0, roles: [], roleSource: 'usage', sprite: id });
const roster = [
  mon('tyranitarmega', 'Tyranitar-Mega', 'tyranitar'),
  mon('rotomwash', 'Rotom-Wash', 'rotom'),
  mon('zamazentacrowned', 'Zamazenta-Crowned', 'zamazenta'),
  mon('garchomp', 'Garchomp'),
  mon('urshifurapidstrike', 'Urshifu-Rapid-Strike', 'urshifu'),
];

const EXPORT = `=== [gen9championsnationaldex] Tonight ===

Sandy (Tyranitar) (F) @ Tyranitarite
Ability: Sand Stream
EVs: 252 Atk / 4 SpD / 252 Spe
Jolly Nature
- Dragon Dance
- Stone Edge

Rotom-Wash @ Leftovers
Ability: Levitate
- Volt Switch
- Hydro Pump

Zamazenta @ Rusted Shield
Ability: Dauntless Shield
- Body Press

Garchomp (M)
Ability: Rough Skin
- Earthquake
`;

describe('reading a Showdown export', () => {
  it('finds species, nicknames and items, and skips team headers', () => {
    const sets = parseExport(EXPORT.replace(/\n/g, '\r\n'));
    expect(sets.map((s) => s.species)).toEqual(['Tyranitar', 'Rotom-Wash', 'Zamazenta', 'Garchomp']);
    expect(sets[0].nickname).toBe('Sandy');
    expect(sets[0].item).toBe('Tyranitarite');
    expect(sets[3].item).toBeUndefined();
    expect(sets[0].text.startsWith('Sandy (Tyranitar)')).toBe(true);
    expect(parseExport('   \n\n  ')).toEqual([]);
  });
});

describe('matching the roster', () => {
  it('matches Megas and Crowned forms on their base species, other forms exactly', () => {
    expect(matchSpecies('Tyranitar', roster)?.id).toBe('tyranitarmega');
    expect(matchSpecies('Zamazenta', roster)?.id).toBe('zamazentacrowned');
    expect(matchSpecies('Rotom-Wash', roster)?.id).toBe('rotomwash');
    expect(matchSpecies('Urshifu-Rapid-Strike', roster)?.id).toBe('urshifurapidstrike');
    expect(matchSpecies('Rotom', roster)).toBeUndefined();
    expect(matchSpecies('Rotom-Heat', roster)).toBeUndefined();
    expect(matchSpecies('Urshifu', roster)).toBeUndefined();
  });

  it('checks a whole team: OK, missing, not on the roster, doubles', () => {
    const c = checkTeam(EXPORT, roster);
    expect(c.ok).toBe(true);
    expect(c.missing.map((m) => m.name)).toEqual(['Urshifu-Rapid-Strike']);
    const bad = checkTeam(EXPORT + '\nPikachu\n- Thunderbolt\n\nGarchomp\n- Outrage\n', roster);
    expect(bad.ok).toBe(false);
    expect(bad.notOnRoster).toEqual(['Pikachu']);
    expect(bad.duplicates).toEqual(['Garchomp']);
    expect(checkTeam('', roster).ok).toBe(false);
  });
});

describe('the lineup', () => {
  it('builds an export of the chosen sets and spots Megas', () => {
    const c = checkTeam(EXPORT, roster);
    const out = lineupExport(c.matched.slice(0, 2));
    expect(parseExport(out).map((s) => s.species)).toEqual(['Tyranitar', 'Rotom-Wash']);
    expect(isMega(roster[0])).toBe(true);
    expect(isMega(roster[2])).toBe(false);
  });
});
