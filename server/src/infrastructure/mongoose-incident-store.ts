import type { QueryFilter } from 'mongoose';
import type {
  CreateIncidentInput,
  IncidentFilters,
  IncidentStore,
  UpdateIncidentInput,
} from '../application/incident-store.js';
import type { Incident } from '../domain/incident.js';
import { IncidentModel, type IncidentDocument } from './incident.model.js';

export class MongooseIncidentStore implements IncidentStore {
  async create(input: CreateIncidentInput): Promise<Incident> {
    const document = await IncidentModel.create(input);
    return document.toJSON() as unknown as Incident;
  }

  async list(filters: IncidentFilters): Promise<Incident[]> {
    const query: QueryFilter<IncidentDocument> = {};
    if (filters.status) query.status = filters.status;
    if (filters.severity) query.severity = filters.severity;
    if (filters.priority) query.priority = filters.priority;
    if (filters.search) {
      const search = filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(search, 'i');
      query.$or = [{ title: pattern }, { description: pattern }, { category: pattern }];
    }
    const documents = await IncidentModel.find(query).sort({ createdAt: -1 });
    return documents.map((document) => document.toJSON() as unknown as Incident);
  }

  async get(id: string): Promise<Incident | null> {
    const document = await IncidentModel.findById(id);
    return document ? (document.toJSON() as unknown as Incident) : null;
  }

  async update(id: string, input: UpdateIncidentInput): Promise<Incident | null> {
    const document = await IncidentModel.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', runValidators: true },
    );
    return document ? (document.toJSON() as unknown as Incident) : null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await IncidentModel.findByIdAndDelete(id);
    return result !== null;
  }
}
