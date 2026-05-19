import { NodeState } from '../../types'
import { NodeCard } from './NodeCard'

interface Props { nodes: NodeState[]; onSelect: (id: string) => void }

export function NodeGrid({ nodes, onSelect }: Props) {
  if (!nodes.length) {
    return (
      <div className="flex items-center gap-3 py-12 text-sm text-ink3">
        <div className="w-4 h-4 rounded-full border-2 border-border animate-spin"
          style={{ borderTopColor: '#8075ff' }}/>
        Conectando con los nodos…
      </div>
    )
  }
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 w-full">
      {nodes.map(n => <NodeCard key={n.id} node={n} onSelect={onSelect} />)}
    </div>
  )
}
