import type { Request, Response } from "express";
import type { AuthRequest } from "../middleware/authMiddleware.js";
export declare const createSOS: (req: Request, res: Response) => Promise<void>;
export declare const getIncidents: (req: Request, res: Response) => Promise<void>;
export declare const updateIncidentStatus: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=incidentController.d.ts.map