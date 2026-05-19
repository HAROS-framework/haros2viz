import React from 'react';
import { Breadcrumb } from '../../components/layout/Breadcrumb';
import styles from './NodeImplView.module.css';
import { useModelStore } from '../../store/modelStore';
import { useUIStore } from '../../store/uiStore';
import DeclarationSection from './DeclarationSection';
import DeclarationRow from './DeclarationRow';
import type { NodeImplementation } from '../../types/layer1';

function formatLanguage(lang?: string) {
  if (!lang) return '';
  if (lang === 'cpp') return 'C++';
  if (lang === 'python') return 'Python';
  return lang;
}

export default function NodeImplView() {
  const model = useModelStore((s) => s.model);
  const codebaseLevel = useUIStore((s) => s.codebaseLevel);

  if (!model) return <div className={styles.root}>Node implementation not found.</div>;
  if (codebaseLevel.type !== 'nodeImpl') return <div className={styles.root}>Node implementation not found.</div>;

  const node = model.node_implementations.find((n) => n.id === codebaseLevel.nodeImplId) as NodeImplementation | undefined;
  if (!node) return <div className={styles.root}>Node implementation not found.</div>;

  return (
    <div className={styles.root}>
      <div className={styles.breadcrumb}><Breadcrumb /></div>

      <header className={styles.header}>
        <div className={styles.title}>{node.executable}</div>
        <div className={styles.meta}>{node.package} · {formatLanguage(node.language)} · {node.node_type}</div>
      </header>

      <div className={styles.sections}>
        <DeclarationSection title="Publishers" count={node.publishers.length} defaultExpanded={node.publishers.length > 0}>
          {node.publishers.map((p) => <DeclarationRow key={p.id} declaration={p} />)}
        </DeclarationSection>

        <DeclarationSection title="Subscribers" count={node.subscriptions.length} defaultExpanded={node.subscriptions.length > 0}>
          {node.subscriptions.map((s) => <DeclarationRow key={s.id} declaration={s} />)}
        </DeclarationSection>

        <DeclarationSection title="Timers" count={node.timers.length} defaultExpanded={node.timers.length > 0}>
          {node.timers.map((t) => <DeclarationRow key={t.id} declaration={t} />)}
        </DeclarationSection>

        <DeclarationSection title="Parameters" count={node.parameters.length} defaultExpanded={node.parameters.length > 0}>
          {node.parameters.map((p) => <DeclarationRow key={p.id} declaration={p} />)}
        </DeclarationSection>

        <DeclarationSection title="Service Servers" count={node.service_servers.length} defaultExpanded={node.service_servers.length > 0}>
          {node.service_servers.map((s) => <DeclarationRow key={s.id} declaration={s} />)}
        </DeclarationSection>

        <DeclarationSection title="Service Clients" count={node.service_clients.length} defaultExpanded={node.service_clients.length > 0}>
          {node.service_clients.map((s) => <DeclarationRow key={s.id} declaration={s} />)}
        </DeclarationSection>

        <DeclarationSection title="Action Servers" count={node.action_servers.length} defaultExpanded={node.action_servers.length > 0}>
          {node.action_servers.map((a) => <DeclarationRow key={a.id} declaration={a} />)}
        </DeclarationSection>

        <DeclarationSection title="Action Clients" count={node.action_clients.length} defaultExpanded={node.action_clients.length > 0}>
          {node.action_clients.map((a) => <DeclarationRow key={a.id} declaration={a} />)}
        </DeclarationSection>
      </div>
    </div>
  );
}
