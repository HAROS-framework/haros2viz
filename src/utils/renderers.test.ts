import { describe, it, expect } from 'vitest'
import { renderIR, renderSubst } from './renderers'

describe('renderIR', () => {
  it('renders eq expressions', () => {
    const out = renderIR(['eq', ['launch_arg_get', 'use_camera'], 'true'])
    expect(out).toBe('arg(use_camera) == "true"')
  })

  it('renders logical and/or/not', () => {
    const expr = ['and', ['eq', ['param_get', 'a'], 1], ['not', ['eq', ['launch_arg_get', 'b'], 'x']]]
    const out = renderIR(expr)
    expect(out).toContain('param(a)')
    expect(out).toContain('arg(b)')
  })

  it('renders unknown ops as «unknown»', () => {
    const out = renderIR(['unknown', 1, 2])
    expect(out).toBe('«unknown»')
  })

  it('recursively renders both operands of eq', () => {
    // Right operand is itself an expression, not a literal
    const out = renderIR(['eq', ['launch_arg_get', 'x'], ['param_get', 'y']])
    expect(out).toBe('arg(x) == param(y)')
  })
})

describe('renderSubst', () => {
  it('renders literal as text', () => {
    const out = renderSubst({ type: 'literal', value: 'x' }, true)
    expect(out).toBe('x')
  })

  it('renders argument_reference as text', () => {
    const out = renderSubst({ type: 'argument_reference', argument_name: 'foo' }, true)
    expect(out).toBe('{foo}')
  })

  it('renders environment_variable as text', () => {
    const out = renderSubst({ type: 'environment_variable', variable_name: 'BAR' }, true)
    expect(out).toBe('$BAR')
  })

  it('renders file_path as text', () => {
    const out = renderSubst({ type: 'file_path', package: 'pkg', relative_path: 'path.py' }, true)
    expect(out).toBe('pkg/path.py')
  })

  it('renders expression by delegating to renderIR', () => {
    const out = renderSubst({ type: 'expression', expression: ['eq', 1, 1] }, true)
    expect(out).toBe('1 == 1')
  })
})
