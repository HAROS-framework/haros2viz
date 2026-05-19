import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, beforeEach } from 'vitest'
import LaunchTreeView from './LaunchTreeView'
import { useModelStore } from '../../store/modelStore'
import { useUIStore } from '../../store/uiStore'

const smallModel = {
  metamodel_version: '1',
  project_name: 'p',
  extraction_timestamp: 't',
  workspaces: [],
  node_implementations: [],
  launch_descriptions: [
    {
      id: 'ld1',
      launch_file_id: 'launch/main.launch.py',
      format: 'python',
      launch_sequence: ['a1'],
      actions: {
        a1: { id: 'a1', action_type: 'node', package: { type: 'literal', value: 'pkg' }, executable: { type: 'literal', value: 'exe' }, provenance: { extraction_method: 'x', confidence: 1.0 } }
      }
    }
  ],
  execution_configurations: [],
  runtime: {},
  issues: [],
  metrics: [],
  verification_results: []
}

describe('LaunchTreeView', () => {
  beforeEach(() => {
    useModelStore.getState().loadModel(smallModel)
    useUIStore.getState().navigateCodebase({ type: 'launch', packageId: 'pkg', launchDescId: 'ld1' })
  })

  it('renders launch file title and node label', () => {
    render(<LaunchTreeView />)
    expect(screen.getByText(/launch\/main.launch.py/)).toBeTruthy()
    expect(screen.getByText(/pkg\/exe/)).toBeTruthy()
  })

  it('selects a node with keyboard and shows detail panel', async () => {
    const user = userEvent.setup()
    render(<LaunchTreeView />)
    const row = screen.getByRole('treeitem')
    expect(row).toBeTruthy()
    row.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByText('package')).toBeTruthy()
    expect(screen.getByText('pkg')).toBeTruthy()
    expect(screen.getByText('executable')).toBeTruthy()
    expect(screen.getByText('exe')).toBeTruthy()
    expect(screen.getByText(/100%/)).toBeTruthy()
  })
})
