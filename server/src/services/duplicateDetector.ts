import Incident from "../models/Incident.js";

export const findDuplicateIncident =
  async (
    latitude: number,
    longitude: number,
    disasterType: string
  ) => {

    const incident =
      await Incident.findOne({
        disasterType,
        latitude: {
          $gte: latitude - 0.01,
          $lte: latitude + 0.01,
        },
        longitude: {
          $gte: longitude - 0.01,
          $lte: longitude + 0.01,
        },
      }).sort({
        createdAt: -1,
      });

    return incident;
  };