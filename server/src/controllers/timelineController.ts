import type{ Request, Response } from "express";
import Timeline from "../models/Timeline.js";

export const getTimeline = async (
  req: Request,
  res: Response
) => {
  try {
    const timeline = await Timeline.find({
      incidentId: req.params.id,
    }).sort({
      createdAt: 1,
    });

    res.json({
      success: true,
      data: timeline,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch timeline",
    });
  }
};