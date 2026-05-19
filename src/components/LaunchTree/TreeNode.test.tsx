import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import TreeNode from './TreeNode'

const nodeAction = {
  id: 'n1',
  action_type: 'node',
  package: { type: 'literal', value: 'pkg' },
  executable: { type: 'literal', value: 'exe' },
  provenance: { extraction_method: 'static', confidence: 0.9 }
}

describe('TreeNode', () => {
  it('renders node label', () => {
    render(<TreeNode action={nodeAction as any} childrenMap={{}} />)
    expect(screen.getByText(/pkg\/exe/)).toBeTruthy()
  })
})
