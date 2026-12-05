import { describe, expect, it } from 'vitest';
import { matchPath } from './router';

describe('matchPath', () => {
  it('matches static paths, ignoring a trailing slash', () => {
    expect(matchPath('/ringmaster-log', '/ringmaster-log')).toEqual({});
    expect(matchPath('/ringmaster-log', '/ringmaster-log/')).toEqual({});
    expect(matchPath('/', '/')).toEqual({});
  });

  it('extracts params', () => {
    expect(matchPath('/room/:code', '/room/K7QX')).toEqual({ code: 'K7QX' });
  });

  it('rejects non-matches', () => {
    expect(matchPath('/room/:code', '/room')).toBeNull();
    expect(matchPath('/health', '/ringmaster-log')).toBeNull();
  });
});
