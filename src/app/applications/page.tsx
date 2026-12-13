import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { Applications } from "./Applications";
export const dynamic = "force-dynamic";
export default async function ApplicationsPage() {
  if (!(await getCurrentUser())) redirect("/login?next=%2Fapplications");
  return <Applications />;
}
