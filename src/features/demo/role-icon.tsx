import { TShirtIcon } from "@phosphor-icons/react/dist/ssr/TShirt";
import { ScissorsIcon } from "@phosphor-icons/react/dist/ssr/Scissors";
import { ChartPieSliceIcon } from "@phosphor-icons/react/dist/ssr/ChartPieSlice";
import type { DemoRole } from "@/domain/demo";
const icons = {
  buyer: [TShirtIcon, "bg-mint text-primary"],
  partner: [ScissorsIcon, "bg-honey text-warning"],
  admin: [ChartPieSliceIcon, "bg-sky text-info"],
} as const;
export function RoleIcon({ role }: { role: DemoRole }) {
  const [Icon, tone] = icons[role];
  return (
    <span
      className={`grid size-12 shrink-0 place-items-center rounded-control md:size-14 ${tone}`}
    >
      <Icon weight="duotone" size="var(--icon-lg)" aria-hidden />
    </span>
  );
}
