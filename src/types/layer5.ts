/**
 * Layer 5: Communication Entities (Topics derived from Layer 4)
 */

import type { ElementProvenance, QoSProfile } from './common';

export interface Topic {
  id: string;
  name: string;
  message_type: string;
  publishers: string[]; // Publication.id references
  subscribers: string[]; // Subscription.id references
  qos_profile: QoSProfile;
  provenance: ElementProvenance;
}
