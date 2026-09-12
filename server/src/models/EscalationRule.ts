import mongoose, { Schema, Document } from 'mongoose';

/**
 * Defines the structure for an Escalation Rule.
 */
export interface IEscalationRule extends Document {
  disasterType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  escalationAfterMinutes: number;
  escalateTo: string;
  active: boolean;
}

const EscalationRuleSchema: Schema<IEscalationRule> = new Schema(
  {
    disasterType: {
      type: String,
      required: [true, 'Disaster type is required.'],
    },
    severity: {
      type: String,
      required: [true, 'Severity level is required.'],
      enum: ['low', 'medium', 'high', 'critical'],
    },
    escalationAfterMinutes: {
      type: Number,
      required: [true, 'Escalation time in minutes is required.'],
    },
    escalateTo: {
      type: String,
      required: [true, 'Target system/user for escalation is required.'],
    },
    active: {
      type: Boolean,
      default: true,
    }
  },
  {
    timestamps: true, // Adds createdAt and updatedAt fields automatically
  }
);
EscalationRuleSchema.index(
    {
        disasterType: 1,
        severity: 1
    },{
        unique:true
    }
);
const EscalationRule = mongoose.model<IEscalationRule>('EscalationRule', EscalationRuleSchema);

export default EscalationRule;