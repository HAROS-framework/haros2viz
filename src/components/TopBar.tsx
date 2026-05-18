import type { Model } from '../types/model'

type Props = {
  model: Model
}

export default function TopBar({ model }: Props) {
  return (
    <div className="topbar">
      <div className="topbar-brand">
        <div className="topbar-logo">H2</div>
        <span className="topbar-name">
          haros2 <span>/ model viewer</span>
        </span>
      </div>
      <span className="topbar-meta">
        {model.project_name} · {model.ros_distro} · {model.extraction_timestamp}
      </span>
    </div>
  )
}
