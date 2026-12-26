import { db } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";
import { updateRiderLocation } from "./rider-location.service.js";

export const updateRiderLocationController = async (req, res) => {
    // Only riders can update their location.
    if (req.user.role !== "rider") {
        throw new ApiError(403, "Only riders can update their location");
    }

    // Verify that the rider belongs to the authenticated user.
    const rider = await db.orm.public.Rider
        .whereUnique({ id: req.params.id })
        .first();

    if (!rider || rider.userId !== req.user.id) {
        throw new ApiError(403, "Rider access forbidden");
    }

    // Store the latest location in Redis.
    const location = await updateRiderLocation({
        riderId: rider.id,
        lat: req.body.lat,
        lng: req.body.lng,
    });

    res.status(200).json({
        success: true,
        message: "Rider location updated",
        data: location,
    });
};