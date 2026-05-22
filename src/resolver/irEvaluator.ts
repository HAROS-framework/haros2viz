import type { IRExpression } from '../types/common';
import type { EvaluationContext } from './types';

export function evaluateIR(expr: IRExpression, ctx: EvaluationContext): unknown {
  if (!Array.isArray(expr)) {
    return expr;
  }

  const [op, ...args] = expr;

  switch (op) {
    case 'eq':
      return evaluateIR(args[0] as IRExpression, ctx) === evaluateIR(args[1] as IRExpression, ctx);

    case 'neq':
      return evaluateIR(args[0] as IRExpression, ctx) !== evaluateIR(args[1] as IRExpression, ctx);

    case 'and': {
      let hasUnknown = false;
      for (const arg of args as IRExpression[]) {
        const value = evaluateIR(arg, ctx);
        if (value === false) return false;
        if (value === null) hasUnknown = true;
      }
      return hasUnknown ? null : true;
    }

    case 'or': {
      let hasUnknown = false;
      for (const arg of args as IRExpression[]) {
        const value = evaluateIR(arg, ctx);
        if (value === true) return true;
        if (value === null) hasUnknown = true;
      }
      return hasUnknown ? null : false;
    }

    case 'not': {
      const value = evaluateIR(args[0] as IRExpression, ctx);
      return value === null ? null : !value;
    }

    case 'launch_arg_get': {
      const name = args[0] as string;
      return name in ctx.argumentValues ? ctx.argumentValues[name] : null;
    }

    case 'param_get': {
      const name = args[0] as string;
      return name in ctx.parameterValues ? ctx.parameterValues[name] : null;
    }

    case 'feature_selected': {
      const name = args[0] as string;
      return ctx.selectedFeatures.has(name);
    }

    case 'var_get': {
      const name = args[0] as string;
      return name in ctx.loopVariables ? ctx.loopVariables[name] : null;
    }

    case 'unknown':
      return null;

    default:
      console.warn(`Unknown IR operator: ${op}`);
      return null;
  }
}

export function evaluateConditions(
  conditions: IRExpression[],
  ctx: EvaluationContext
): boolean | null {
  if (conditions.length === 0) {
    return true;
  }

  let hasUnknown = false;

  for (const condition of conditions) {
    const result = evaluateIR(condition, ctx);
    if (result === false) {
      return false;
    }
    if (result === null) {
      hasUnknown = true;
    }
  }

  return hasUnknown ? null : true;
}
