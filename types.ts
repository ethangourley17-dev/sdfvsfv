
export type VoiceOption = 'Kore' | 'Puck' | 'Charon' | 'Zephyr' | 'Fenrir';
export type CallOutcome = 'Appointment Set' | 'Voicemail' | 'Not Interested' | 'Follow-up' | 'In Progress' | 'Error';

export interface Contact {
  id: string;
  name: string;
  phone: string;
  status: 'Pending' | 'Called';
}

export interface Reminder {
  id: string;
  type: 'SMS' | 'Email';
  sendAt: string; // ISO string
  status: 'Pending' | 'Sent' | 'Failed';
}

export interface CallLog {
  id: string;
  contactId: string;
  contactName: string;
  transcript: string;
  outcome: CallOutcome;
  timestamp: string;
  appointmentDateTime?: string; // ISO string
  reminders?: Reminder[];
}

export interface CampaignStats {
  totalCalls: number;
  appointmentsSet: number;
  conversionRate: number; // as percentage
}

export interface Campaign {
  id: string;
  name: string;
  goal: string;
  contactList: Contact[];
  script: string;
  objectionHandlers: { id: string, objection: string; response: string }[];
  voice: VoiceOption;
  model: string; // e.g., 'gemini-3-pro-preview'
  stats: CampaignStats;
  callLogs: CallLog[];
  isSimulating: boolean;
}
