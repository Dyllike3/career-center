import { validateProjectInput } from "@/lib/careerHistory";
import { recordRoutes } from "@/server/historyRoutes";
import { projectService } from "@/server/services/careerHistoryService";

const routes = recordRoutes("projects", projectService, validateProjectInput);

export const PUT = routes.PUT;
export const DELETE = routes.DELETE;
