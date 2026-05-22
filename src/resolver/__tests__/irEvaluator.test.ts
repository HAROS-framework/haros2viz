import { describe, expect, it } from 'vitest';
import { evaluateIR, evaluateConditions } from '../irEvaluator';
import type { EvaluationContext } from '../types';

const baseContext: EvaluationContext = {
  argumentValues: {},
  parameterValues: {},
  selectedFeatures: new Set(),
  loopVariables: {},
};

describe('evaluateIR', () => {
  it('returns literal scalars unchanged', () => {
    expect(evaluateIR('hello', baseContext)).toBe('hello');
    expect(evaluateIR(42, baseContext)).toBe(42);
    expect(evaluateIR(true, baseContext)).toBe(true);
  });

  it('evaluates eq and neq correctly', () => {
    expect(evaluateIR(['eq', 'a', 'a'], baseContext)).toBe(true);
    expect(evaluateIR(['eq', 'a', 'b'], baseContext)).toBe(false);
    expect(evaluateIR(['neq', 'a', 'b'], baseContext)).toBe(true);
    expect(evaluateIR(['neq', 'a', 'a'], baseContext)).toBe(false);
  });

  it('supports launch_arg_get and param_get', () => {
    const ctx: EvaluationContext = {
      ...baseContext,
      argumentValues: { mode: 'advanced' },
      parameterValues: { count: 3 },
    };

    expect(evaluateIR(['launch_arg_get', 'mode'], ctx)).toBe('advanced');
    expect(evaluateIR(['param_get', 'count'], ctx)).toBe(3);
    expect(evaluateIR(['launch_arg_get', 'missing'], ctx)).toBeNull();
  });

  it('evaluates feature_selected and var_get', () => {
    const ctx: EvaluationContext = {
      ...baseContext,
      selectedFeatures: new Set(['debug']),
      loopVariables: { item: 'value' },
    };

    expect(evaluateIR(['feature_selected', 'debug'], ctx)).toBe(true);
    expect(evaluateIR(['feature_selected', 'release'], ctx)).toBe(false);
    expect(evaluateIR(['var_get', 'item'], ctx)).toBe('value');
    expect(evaluateIR(['var_get', 'missing'], ctx)).toBeNull();
  });

  it('short-circuits and and or correctly', () => {
    expect(evaluateIR(['and', true, false, ['unknown']], baseContext)).toBe(false);
    expect(evaluateIR(['and', true, ['unknown']], baseContext)).toBeNull();
    expect(evaluateIR(['or', false, true, ['unknown']], baseContext)).toBe(true);
    expect(evaluateIR(['or', false, ['unknown']], baseContext)).toBeNull();
  });

  it('handles not and unknown', () => {
    expect(evaluateIR(['not', false], baseContext)).toBe(true);
    expect(evaluateIR(['not', ['unknown']], baseContext)).toBeNull();
  });
});

describe('evaluateConditions', () => {
  it('returns true for no conditions', () => {
    expect(evaluateConditions([], baseContext)).toBe(true);
  });

  it('returns false when any condition is false', () => {
    expect(
      evaluateConditions([
        ['eq', ['launch_arg_get', 'mode'], 'advanced'],
        false,
      ], baseContext)
    ).toBe(false);
  });

  it('returns null when any condition is indeterminate', () => {
    expect(
      evaluateConditions([
        true,
        ['unknown'],
      ], baseContext)
    ).toBeNull();
  });
});
