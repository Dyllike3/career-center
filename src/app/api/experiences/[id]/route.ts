import { validateExperienceInput } from "@/lib/careerHistory";
import { recordRoutes } from "@/server/historyRoutes";
import { experienceService } from "@/server/services/careerHistoryService";

const routes = recordRoutes("experiences", experienceService, validateExperienceInput);

export const PUT = routes.PUT;
export const DELETE = routes.DELETE;
