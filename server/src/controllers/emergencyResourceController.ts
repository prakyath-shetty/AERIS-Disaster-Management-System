import type{ Request, Response } from "express";
import EmergencyResource from "../models/EmergencyResource.js";
import {
  getAvailableResources,
  dispatchResource,
  releaseResource,
} from "../services/emergencyResourceService.js";

export const createResource = async (req: Request, res: Response) => {
  try {
    const resource = await EmergencyResource.create(req.body);

    res.status(201).json({
      success: true,
      data: resource,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create resource",
    });
  }
};

export const getResources = async (_req: Request, res: Response) => {
  const resources = await EmergencyResource.find();

  res.json({
    success: true,
    data: resources,
  });
};

export const getDepartmentResources = async (
  req: Request,
  res: Response
) => {
  const resources = await getAvailableResources(req.params.department as string);

  res.json({
    success: true,
    data: resources,
  });
};

export const dispatchEmergencyResource = async (
  req: Request,
  res: Response
) => {
  const resource = await dispatchResource(
    req.params.resourceId as string,
    req.params.incidentId as string
  );

  res.json({
    success: true,
    data: resource,
  });
};

export const releaseEmergencyResource = async (
  req: Request,
  res: Response
) => {
  const resource = await releaseResource(req.params.resourceId as string);

  res.json({
    success: true,
    data: resource,
  });
};