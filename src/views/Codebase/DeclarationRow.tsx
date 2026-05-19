import React from 'react';
import styles from './DeclarationRow.module.css';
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
import { getDeclarationPrimaryLabel, getDeclarationSecondaryLabel, getDeclarationConditions, getDeclarationSource } from './declarationUtils';
import SourceLocation from '../../components/SourceLocation';
import ConfidenceDot from '../../components/ConfidenceDot';
import { condBadge } from '../../utils/renderers';

type Declaration =
  | PublisherDeclaration
  | SubscriptionDeclaration
  | TimerDeclaration
  | ParameterDeclaration
  | ServiceServerDeclaration
  | ServiceClientDeclaration
  | ActionServerDeclaration
  | ActionClientDeclaration;

interface Props {
  declaration: Declaration;
}

export default function DeclarationRow({ declaration }: Props) {
  const primary = getDeclarationPrimaryLabel(declaration);
  const secondary = getDeclarationSecondaryLabel(declaration);
  const conditions = getDeclarationConditions(declaration);
  const source = getDeclarationSource(declaration);
  const confidence = declaration.provenance?.confidence ?? 1.0;

  return (
    <div className={styles.row} data-testid="declaration-row">
      <div className={styles.main}>
        <div className={styles.titleRow}>
          <div className={styles.primary}>{primary}</div>
          {secondary ? <div className={styles.secondary}>{secondary}</div> : null}
        </div>
        {conditions && conditions.length ? <div className={styles.conds}>{condBadge(conditions)}</div> : null}
      </div>
      <div className={styles.meta}>
        <ConfidenceDot confidence={confidence} />
        <SourceLocation source={source} />
      </div>
    </div>
  );
}
