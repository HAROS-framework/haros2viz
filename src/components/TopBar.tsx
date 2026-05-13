import type { ModelMeta } from '../types'

type Props = {
  meta: ModelMeta
}

export default function TopBar({ meta }: Props) {
  return (
    <div className="topbar">
      <div className="topbar-brand">
        <div className="topbar-logo">H2</div>
        <span className="topbar-name">
          haros2 <span>/ model viewer</span>
        </span>
      </div>
      <span className="topbar-meta">
        {meta.project} · {meta.ros_distro} · {meta.extracted}
      </span>
    </div>
  )
}
