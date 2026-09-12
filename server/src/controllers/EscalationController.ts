import type{Request,Response} from "express";
import Incident from "../models/Incident.js";
import EscalationRule from "../models/EscalationRule.js";
import { checkEscalation } from "../services/escalationService.js"; 
export const checkEscalationController = async(
    req:Request,
    res:Response
):Promise<void> => {
    try{
         const{incidentId} = req.params;
         const incident = await Incident.findById(incidentId);
         if(!incident){
          res.status(404).json({
            success:false,
            message:"Incident not found",
          });
          return;
         }
         const escalation = await checkEscalation({
            status:incident.status,
            createdAt:incident.createdAt,
            disasterType:incident.disasterType,
            severity:incident.severity,
            currentEscalateTarget:null,

         })
         res.status(200).json({
            success :true,
            data:escalation,
         });
    }catch(error){
        console.error(error);
        res.status(500).json({
            success:false,
            message:"Failed to check escalation",
        });
    }

};
export const createEscalationRule = async(
       req:Request,
    res:Response
):Promise<void> => {
    try{
        const rule = await EscalationRule.create(req.body);
         res.status(201).json({
            success:true,
            data:rule,
         });
    }catch(error){
        console.error(error);
        res.status(500).json({
            success:false,
            message:"Failed to create escalation rule",
        });
    }
};
