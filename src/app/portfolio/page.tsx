import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { Portfolio } from "./Portfolio";
export const dynamic = "force-dynamic";
export default async function PortfolioPage() {
  if (!(await getCurrentUser())) redirect("/login?next=%2Fportfolio");
  return <Portfolio />;
}
