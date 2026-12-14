import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { IncidentModel } from '../../src/infrastructure/incident.model.js';

const app = createApp();
let mongo: MongoMemoryServer | undefined;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}, 120_000);

beforeEach(async () => {
  await IncidentModel.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

describe('incident persistence and API', () => {
  it('creates an incident with validated fields, default status, and timestamps', async () => {
    const response = await request(app).post('/api/incidents').send({
      title: 'Database latency',
      description: 'Elevated query duration',
      severity: 'high',
      priority: 'P1',
      category: 'database',
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: expect.any(String),
      title: 'Database latency',
      description: 'Elevated query duration',
      severity: 'high',
      priority: 'P1',
      category: 'database',
      status: 'open',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect(response.body).not.toHaveProperty('_id');
  });

  it.each([
    [{ title: '   ', severity: 'low', priority: 'P4' }, 'title'],
    [{ title: 'Valid title', severity: 'urgent', priority: 'P4' }, 'severity'],
    [{ title: 'Valid title', severity: 'low', priority: 'P5' }, 'priority'],
  ])('rejects invalid create data %#', async (body) => {
    const response = await request(app).post('/api/incidents').send(body);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ status: 400, title: expect.any(String) });
    expect(JSON.stringify(response.body)).not.toMatch(/at /);
    expect(await IncidentModel.countDocuments()).toBe(0);
  });

  it('lists newest first and filters by search, status, severity, and priority', async () => {
    const older = await IncidentModel.create({
      title: 'Payment gateway timeout',
      description: 'Checkout delays',
      severity: 'high',
      priority: 'P1',
      category: 'payments',
    });
    await IncidentModel.updateOne({ _id: older._id }, { createdAt: new Date('2024-01-01') });
    await IncidentModel.create({
      title: 'Payment queue warning',
      description: 'Queue near capacity',
      severity: 'medium',
      priority: 'P2',
      category: 'payments',
      status: 'in-progress',
    });
    await IncidentModel.create({
      title: 'Search service recovered',
      description: 'Normal latency',
      severity: 'low',
      priority: 'P4',
      category: 'search',
      status: 'resolved',
    });

    const list = await request(app).get('/api/incidents');
    const filtered = await request(app)
      .get('/api/incidents')
      .query({ search: 'payment', status: 'in-progress', severity: 'medium', priority: 'P2' });

    expect(list.status).toBe(200);
    expect(list.body.map((incident: { title: string }) => incident.title)).toEqual([
      'Search service recovered',
      'Payment queue warning',
      'Payment gateway timeout',
    ]);
    expect(filtered.status).toBe(200);
    expect(filtered.body).toHaveLength(1);
    expect(filtered.body[0]).toMatchObject({ title: 'Payment queue warning', priority: 'P2' });
  });

  it('retrieves, updates, and deletes an incident', async () => {
    const created = await request(app).post('/api/incidents').send({
      title: 'Disk pressure',
      description: 'Node nearing capacity',
      severity: 'medium',
      priority: 'P2',
    });
    const id = created.body.id as string;
    const retrieved = await request(app).get(`/api/incidents/${id}`);
    const updated = await request(app).patch(`/api/incidents/${id}`).send({
      title: 'Disk pressure on primary',
      priority: 'P1',
      status: 'in-progress',
    });
    const deleted = await request(app).delete(`/api/incidents/${id}`);

    expect(retrieved.status).toBe(200);
    expect(retrieved.body.id).toBe(id);
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      id,
      title: 'Disk pressure on primary',
      priority: 'P1',
      status: 'in-progress',
    });
    expect(updated.body.updatedAt).not.toBe(retrieved.body.updatedAt);
    expect(deleted.status).toBe(204);
    expect(await IncidentModel.findById(id)).toBeNull();
  });

  it('returns consistent errors for invalid IDs and missing incidents', async () => {
    const invalid = await request(app).get('/api/incidents/not-an-object-id');
    const missing = await request(app).patch('/api/incidents/507f1f77bcf86cd799439011').send({
      status: 'resolved',
    });

    expect(invalid.status).toBe(400);
    expect(missing.status).toBe(404);
    expect(invalid.body).toMatchObject({ status: 400, title: expect.any(String) });
    expect(missing.body).toMatchObject({ status: 404, title: expect.any(String) });
    expect(JSON.stringify(invalid.body)).not.toMatch(/at /);
    expect(JSON.stringify(missing.body)).not.toMatch(/"stack"|\\n\\s+at\\s/);
  });

  it.each([{ status: 'blocked' }, { severity: 'critical' }, { priority: 'P0' }])(
    'rejects invalid incident filters %#',
    async (filters) => {
      const response = await request(app).get('/api/incidents').query(filters);

      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({ status: 400, title: expect.any(String) });
    },
  );
});
