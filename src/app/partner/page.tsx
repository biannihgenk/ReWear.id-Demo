import { RoleShell } from "@/features/demo/role-shell";
import { perspectives } from "@/data/seed";
export const metadata = { title: perspectives.partner.title };
export default function Page() {
  return <RoleShell role="partner" />;
}
