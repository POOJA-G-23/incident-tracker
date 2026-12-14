import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { incidentPriorities, incidentSeverities, incidentStatuses } from '../domain/incident.js';

const incidentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '', trim: true, maxlength: 5000 },
    severity: { type: String, enum: incidentSeverities, required: true },
    priority: { type: String, enum: incidentPriorities, required: true },
    category: { type: String, default: '', trim: true, maxlength: 100 },
    status: { type: String, enum: incidentStatuses, default: 'open' },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_document, result: Record<string, unknown>) => {
        result.id = String(result._id);
        delete result._id;
        delete result.__v;
      },
    },
  },
);

incidentSchema.index({ title: 'text', description: 'text', category: 'text' });

export type IncidentDocument = InferSchemaType<typeof incidentSchema>;
export const IncidentModel = mongoose.model('Incident', incidentSchema);
