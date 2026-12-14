import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';

describe('GET /healthz', () => {
  it('responds 200 with status ok', async () => {
    const response = await request(createApp()).get('/healthz');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});

describe('GET /readyz', () => {
  it('responds 200 when ping succeeds', async () => {
    const app = createApp({ pingMongo: async () => true });
    const response = await request(app).get('/readyz');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ready' });
  });

  it('responds 503 problem-details when ping fails', async () => {
    const app = createApp({ pingMongo: async () => false });
    const response = await request(app).get('/readyz');
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      title: expect.any(String) as string,
      status: 503,
    });
    expect(JSON.stringify(response.body)).not.toMatch(/at /);
  });

  it('responds 503 with a sanitized body when ping rejects', async () => {
    const app = createApp({
      pingMongo: async () => {
        throw new Error('MongoDB internal connection detail');
      },
    });

    const response = await request(app).get('/readyz');

    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ status: 503 });
    expect(JSON.stringify(response.body)).not.toContain('MongoDB internal connection detail');
    expect(JSON.stringify(response.body)).not.toMatch(/at /);
  });

  it('keeps liveness healthy when MongoDB ping fails', async () => {
    const app = createApp({ pingMongo: async () => false });

    const response = await request(app).get('/healthz');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
