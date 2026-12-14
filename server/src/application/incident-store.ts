import type {
  Incident,
  IncidentPriority,
  IncidentSeverity,
  IncidentStatus,
} from '../domain/incident.js';

export interface CreateIncidentInput {
  title: string;
  description: string;
  severity: IncidentSeverity;
  priority: IncidentPriority;
  category: string;
  status?: IncidentStatus;
}

export interface UpdateIncidentInput {
  title?: string;
  description?: string;
  severity?: IncidentSeverity;
  priority?: IncidentPriority;
  category?: string;
  status?: IncidentStatus;
}

export interface IncidentFilters {
  search?: string;
  status?: IncidentStatus;
  severity?: IncidentSeverity;
  priority?: IncidentPriority;
}

export interface IncidentStore {
  create(input: CreateIncidentInput): Promise<Incident>;
  list(filters: IncidentFilters): Promise<Incident[]>;
  get(id: string): Promise<Incident | null>;
  update(id: string, input: UpdateIncidentInput): Promise<Incident | null>;
  delete(id: string): Promise<boolean>;
}
