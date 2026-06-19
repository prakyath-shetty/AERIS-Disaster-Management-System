import type{ Request, Response } from "express";
import Incident from "../models/Incident.js";

export const receiveSMS = async (
  req: Request,
  res: Response
) => {
  try {
    console.log("SMS Received:", req.body);

    const incident = await Incident.create({
      incidentId: `SMS-${Date.now()}`,
      latitude: 0,
      longitude: 0,
      disasterType: "other",
      description: req.body.message || "SMS Alert",
      source: "sms",
      locationName: "Location Unknown",
    });

    res.status(200).json({
      success: true,
      data: incident,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to process SMS",
    });
  }
};