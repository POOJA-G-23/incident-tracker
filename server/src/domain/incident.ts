export const incidentSeverities = ['low', 'medium', 'high'] as const;
export const incidentPriorities = ['P1', 'P2', 'P3', 'P4'] as const;
export const incidentStatuses = ['open', 'in-progress', 'resolved'] as const;

export type IncidentSeverity = (typeof incidentSeverities)[number];
export type IncidentPriority = (typeof incidentPriorities)[number];
export type IncidentStatus = (typeof incidentStatuses)[number];

export interface Incident {
  id: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  priority: IncidentPriority;
  category: string;
  status: IncidentStatus;
  createdAt: string;
  updatedAt: string;
}
