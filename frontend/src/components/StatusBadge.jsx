import { statusLabel } from "../services/presentation";
import { statusAppearance } from "../services/statusAppearance";
export default function StatusBadge({ value }) {
  const appearance = statusAppearance(value);
  return (
    <span className={"status-badge status-badge--" + appearance.tone}>
      <span className="status-symbol" aria-hidden="true">
        {appearance.symbol}
      </span>{" "}
      {statusLabel(value)}
    </span>
  );
}
