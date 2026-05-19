import type {
  PublisherDeclaration,
  SubscriptionDeclaration,
  TimerDeclaration,
  ParameterDeclaration,
  ServiceServerDeclaration,
  ServiceClientDeclaration,
  ActionServerDeclaration,
  ActionClientDeclaration,
} from '../../types/layer1';
import type { IRExpression, SourceRef } from '../../types/common';
import { formatDuration } from '../../utils/formatDuration';

type Declaration =
  | PublisherDeclaration
  | SubscriptionDeclaration
  | TimerDeclaration
  | ParameterDeclaration
  | ServiceServerDeclaration
  | ServiceClientDeclaration
  | ActionServerDeclaration
  | ActionClientDeclaration;

export function getDeclarationPrimaryLabel(decl: Declaration): string {
  if ('topic_name' in decl) return decl.topic_name;
  if ('service_name' in decl) return decl.service_name;
  if ('action_name' in decl) return decl.action_name;
  if ('name' in decl) return decl.name;
  if ('id' in decl) return decl.id;
  return '';
}

export function getDeclarationSecondaryLabel(decl: Declaration): string | undefined {
  if ('message_type' in decl) return decl.message_type;
  if ('service_type' in decl) return decl.service_type;
  if ('action_type' in decl) return decl.action_type;
  if ('type' in decl && (decl as ParameterDeclaration).type) return (decl as ParameterDeclaration).type;
  if ('period' in decl) return formatDuration((decl as TimerDeclaration).period);
  return undefined;
}

export function getDeclarationConditions(decl: Declaration): IRExpression[] {
  // Many declarations include `creation_conditions`
  // Fallback to empty array when missing
  // @ts-expect-error - creation_conditions may not exist on every union member
  return (decl as { creation_conditions?: IRExpression[] }).creation_conditions ?? [];
}

export function getDeclarationSource(decl: Declaration): SourceRef | undefined {
  // Prefer callback source_location if present
  // @ts-expect-error callback_info may not exist on every union member
  const cb = (decl as { callback_info?: { source_location?: SourceRef } }).callback_info;
  if (cb && cb.source_location) return cb.source_location;

  // Fall back to provenance.source_location when available
  // @ts-expect-error provenance exists on all declaration types per metamodel
  const prov = (decl as { provenance?: { source_location?: SourceRef } }).provenance;
  if (prov && prov.source_location) return prov.source_location;

  return undefined;
}

// formatDuration is provided by src/utils/formatDuration.ts
