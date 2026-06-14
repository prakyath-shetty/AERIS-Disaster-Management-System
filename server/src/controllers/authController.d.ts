import type { Request, Response } from "express";
export declare const registerAuthority: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const loginAuthority: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getAuthorities: (req: Request, res: Response) => Promise<void>;
export declare const deleteAuthority: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=authController.d.ts.map