import { describe, expect, it } from 'vitest';
import { loadConfig } from '../../src/config.js';

describe('loadConfig', () => {
  it('applies defaults when the environment is empty', () => {
    const config = loadConfig({});
    expect(config.PORT).toBe(4000);
    expect(config.NODE_ENV).toBe('development');
  });

  it('rejects an invalid port', () => {
    expect(() => loadConfig({ PORT: 'not-a-number' })).toThrow(/Invalid environment configuration/);
  });
});
