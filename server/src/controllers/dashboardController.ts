import type { Request, Response } from "express";
import Incident from "../models/Incident.js";

export const getDashboardStats = async (
  req: Request,
  res: Response
) => {
  try {
    const totalIncidents =
      await Incident.countDocuments();

    const pending =
      await Incident.countDocuments({
        status: "pending",
      });

    const responding =
      await Incident.countDocuments({
        status: "responding",
      });

    const resolved =
      await Incident.countDocuments({
        status: "resolved",
      });

    const highPriority =
      await Incident.countDocuments({
        priorityScore: { $gte: 80 },
      });

    const highestPriority =
      await Incident.findOne()
        .sort({ priorityScore: -1 });

    res.status(200).json({
      success: true,
      data: {
        totalIncidents,
        pending,
        responding,
        resolved,
        highPriority,
        highestPriority,
      },
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message:
        "Failed to fetch dashboard stats",
    });
  }
};