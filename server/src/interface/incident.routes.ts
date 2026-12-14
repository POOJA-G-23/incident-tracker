import { Router, type Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import type { IncidentStore } from '../application/incident-store.js';
import { incidentPriorities, incidentSeverities, incidentStatuses } from '../domain/incident.js';

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).default(''),
  severity: z.enum(incidentSeverities),
  priority: z.enum(incidentPriorities),
  category: z.string().trim().max(100).default(''),
  status: z.enum(incidentStatuses).optional(),
});

const updateSchema = createSchema.partial();
const filtersSchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(incidentStatuses).optional(),
  severity: z.enum(incidentSeverities).optional(),
  priority: z.enum(incidentPriorities).optional(),
});

function problem(res: Response, status: number, title: string, detail: string) {
  res.status(status).json({ type: 'about:blank', title, status, detail });
}

export function incidentRouter(store: IncidentStore): Router {
  const router = Router();

  router.post('/api/incidents', async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      problem(res, 400, 'Invalid incident', 'The submitted incident fields are invalid');
      return;
    }
    try {
      res.status(201).json(await store.create(parsed.data));
    } catch {
      problem(res, 503, 'Service unavailable', 'Incident storage is unavailable');
    }
  });

  router.get('/api/incidents', async (req, res) => {
    const parsed = filtersSchema.safeParse(req.query);
    if (!parsed.success) {
      problem(res, 400, 'Invalid filters', 'The supplied incident filters are invalid');
      return;
    }
    try {
      res.status(200).json(await store.list(parsed.data));
    } catch {
      problem(res, 503, 'Service unavailable', 'Incident storage is unavailable');
    }
  });

  router.get('/api/incidents/:id', async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      problem(res, 400, 'Invalid incident ID', 'The incident ID is not a valid ObjectId');
      return;
    }
    try {
      const incident = await store.get(req.params.id);
      if (!incident) {
        problem(res, 404, 'Incident not found', 'No incident exists with that ID');
        return;
      }
      res.status(200).json(incident);
    } catch {
      problem(res, 503, 'Service unavailable', 'Incident storage is unavailable');
    }
  });

  router.patch('/api/incidents/:id', async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      problem(res, 400, 'Invalid incident ID', 'The incident ID is not a valid ObjectId');
      return;
    }
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success || Object.keys(parsed.data).length === 0) {
      problem(res, 400, 'Invalid incident', 'The submitted incident fields are invalid');
      return;
    }
    try {
      const incident = await store.update(req.params.id, parsed.data);
      if (!incident) {
        problem(res, 404, 'Incident not found', 'No incident exists with that ID');
        return;
      }
      res.status(200).json(incident);
    } catch {
      problem(res, 503, 'Service unavailable', 'Incident storage is unavailable');
    }
  });

  router.delete('/api/incidents/:id', async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      problem(res, 400, 'Invalid incident ID', 'The incident ID is not a valid ObjectId');
      return;
    }
    try {
      if (!(await store.delete(req.params.id))) {
        problem(res, 404, 'Incident not found', 'No incident exists with that ID');
        return;
      }
      res.status(204).end();
    } catch {
      problem(res, 503, 'Service unavailable', 'Incident storage is unavailable');
    }
  });

  return router;
}
