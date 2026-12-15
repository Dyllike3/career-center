import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { Planner } from "./Planner";
export const dynamic = "force-dynamic";
export default async function PlannerPage() {
  if (!(await getCurrentUser())) redirect("/login?next=%2Fplanner");
  return <Planner />;
}
