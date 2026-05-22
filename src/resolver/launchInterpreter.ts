import type {
  LaunchDescription,
  LaunchAction,
  LaunchSubstitution,
  NodeAction,
  DeclareArgumentAction,
  GroupAction,
  PushNamespaceAction,
  IncludeAction,
  SetParameterAction,
} from '../types/layer2';
import type { EvaluationContext, InterpretedNodeAction, ScopeContext } from './types';
import { evaluateConditions, evaluateIR } from './irEvaluator';

export function resolveSubstitution(
  subst: LaunchSubstitution,
  ctx: EvaluationContext
): unknown {
  switch (subst.type) {
    case 'literal':
      return subst.value;

    case 'argument_reference':
      return ctx.argumentValues[subst.argument_name] ?? subst.default_value ?? null;

    case 'environment_variable':
      return subst.default_value ?? null;

    case 'file_path':
      return `${subst.package}/${subst.relative_path}`;

    case 'expression':
      return evaluateIR(subst.expression, ctx);

    default:
      return null;
  }
}

export function interpretLaunchDescription(
  launchDescId: string,
  allDescriptions: Map<string, LaunchDescription>,
  initialScope: ScopeContext
): InterpretedNodeAction[] {
  const ld = allDescriptions.get(launchDescId);
  if (!ld) {
    return [];
  }

  let evalCtx: EvaluationContext = {
    argumentValues: initialScope.argumentValues,
    parameterValues: initialScope.parameters,
    selectedFeatures: new Set(),
    loopVariables: {},
  };

  return walkSequence(ld.launch_sequence, ld.actions, initialScope, evalCtx, allDescriptions, launchDescId);
}

function walkSequence(
  sequence: string[],
  actions: Record<string, LaunchAction>,
  scope: ScopeContext,
  evalCtx: EvaluationContext,
  allDescriptions: Map<string, LaunchDescription>,
  sourceDescId: string
): InterpretedNodeAction[] {
  const results: InterpretedNodeAction[] = [];

  for (const actionId of sequence) {
    const action = actions[actionId];
    if (!action) {
      continue;
    }

    const condResult = evaluateConditions(action.conditions, evalCtx);
    if (condResult === false) {
      continue;
    }

    const confidencePenalty = condResult === null ? 0.2 : 0;
    const actionConfidence = (action.provenance.confidence ?? 1.0) - confidencePenalty;

    switch (action.action_type) {
      case 'declare_argument': {
        const declareAction = action as DeclareArgumentAction;
        if (!(declareAction.name in scope.argumentValues) && declareAction.default_value !== undefined) {
          const resolved = resolveSubstitution(declareAction.default_value, evalCtx);
          const updatedArgs = { ...scope.argumentValues, [declareAction.name]: String(resolved) };
          scope = { ...scope, argumentValues: updatedArgs };
          evalCtx = { ...evalCtx, argumentValues: updatedArgs };
        }
        break;
      }

      case 'set_parameter': {
        const setAction = action as SetParameterAction;
        const resolved = resolveSubstitution(setAction.value, evalCtx);
        const updatedParameters = { ...scope.parameters, [setAction.name]: resolved };
        scope = { ...scope, parameters: updatedParameters };
        evalCtx = { ...evalCtx, parameterValues: updatedParameters };
        break;
      }

      case 'push_namespace': {
        const pushAction = action as PushNamespaceAction;
        const namespace = resolveSubstitution(pushAction.namespace, evalCtx) as string;
        const childScope: ScopeContext = {
          ...scope,
          namespaceStack: [...scope.namespaceStack, namespace],
        };
        const childEvalCtx = { ...evalCtx, parameterValues: childScope.parameters };
        const childResults = walkSequence(
          pushAction.children,
          actions,
          childScope,
          childEvalCtx,
          allDescriptions,
          sourceDescId
        );
        results.push(
          ...childResults.map((r) => ({
            ...r,
            confidence: r.confidence - confidencePenalty,
          }))
        );
        break;
      }

      case 'group': {
        const groupAction = action as GroupAction;
        const namespace = groupAction.namespace
          ? (resolveSubstitution(groupAction.namespace, evalCtx) as string)
          : '';
        const extraParams = groupAction.set_parameters
          ? Object.fromEntries(
              Object.entries(groupAction.set_parameters).map(([key, value]) => [
                key,
                resolveSubstitution(value, evalCtx),
              ])
            )
          : {};
        const childScope: ScopeContext = {
          ...scope,
          namespaceStack: namespace ? [...scope.namespaceStack, namespace] : scope.namespaceStack,
          parameters: { ...scope.parameters, ...extraParams },
        };
        const childEvalCtx = { ...evalCtx, parameterValues: childScope.parameters };
        const childResults = walkSequence(
          groupAction.children,
          actions,
          childScope,
          childEvalCtx,
          allDescriptions,
          sourceDescId
        );
        results.push(
          ...childResults.map((r) => ({
            ...r,
            confidence: r.confidence - confidencePenalty,
          }))
        );
        break;
      }

      case 'include': {
        const includeAction = action as IncludeAction;
        const mappedArgs: Record<string, string> = {};
        if (includeAction.argument_mappings) {
          for (const [key, subst] of Object.entries(includeAction.argument_mappings)) {
            const resolved = resolveSubstitution(subst, evalCtx);
            mappedArgs[key] = resolved !== null && resolved !== undefined ? String(resolved) : '';
          }
        }
        const childScope: ScopeContext = {
          ...scope,
          argumentValues: {
            ...scope.argumentValues,
            ...mappedArgs,
          },
        };
        const childResults = interpretLaunchDescription(
          includeAction.included_launch_id,
          allDescriptions,
          childScope
        );
        results.push(
          ...childResults.map((r) => ({
            ...r,
            confidence: r.confidence - confidencePenalty,
          }))
        );
        break;
      }

      case 'node': {
        const nodeAction = action as NodeAction;
        const resolvedPackage = resolveSubstitution(nodeAction.package, evalCtx) as string | null;
        const resolvedExecutable = resolveSubstitution(nodeAction.executable, evalCtx) as string | null;
        if (!resolvedPackage || !resolvedExecutable) {
          break;
        }

        const resolvedName = nodeAction.name
          ? (resolveSubstitution(nodeAction.name, evalCtx) as string | null)
          : resolvedExecutable;
        const namespaceRaw = nodeAction.namespace
          ? (resolveSubstitution(nodeAction.namespace, evalCtx) as string | null)
          : '';
        const resolvedNamespace = qualifyNamespace(scope.namespaceStack, namespaceRaw ?? '');

        const resolvedParams: Record<string, unknown> = { ...scope.parameters };
        if (nodeAction.parameters) {
          for (const [key, subst] of Object.entries(nodeAction.parameters)) {
            resolvedParams[key] = resolveSubstitution(subst, evalCtx);
          }
        }

        const remappings = (nodeAction.remappings ?? []).map((mapping) => ({
          from: mapping.from,
          to: String(resolveSubstitution(mapping.to, evalCtx) ?? mapping.from),
        }));

        results.push({
          sourceActionId: nodeAction.id,
          launchDescriptionId: sourceDescId,
          resolvedPackage,
          resolvedExecutable,
          resolvedName,
          resolvedNamespace,
          argumentValues: evalCtx.argumentValues,
          resolvedParameters: resolvedParams,
          remappings,
          rosArguments: nodeAction.ros_arguments ?? [],
          confidence: actionConfidence,
          provenance: action.provenance,
        });
        break;
      }
    }
  }

  return results;
}

function qualifyNamespace(stack: string[], local: string): string {
  const base = stack.filter(Boolean).join('/');
  const normalizedLocal = local?.toString() ?? '';

  if (!base && !normalizedLocal) {
    return '/';
  }

  if (!base) {
    return normalizedLocal.startsWith('/') ? normalizedLocal : `/${normalizedLocal}`;
  }

  if (!normalizedLocal) {
    return `/${base}`;
  }

  if (normalizedLocal.startsWith('/')) {
    return normalizedLocal;
  }

  return `/${base}/${normalizedLocal}`;
}
