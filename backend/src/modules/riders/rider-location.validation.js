import { z } from "zod";

export const riderLocationSchema = z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
});

export function validateRiderLocation(req, res, next) {
    const result = riderLocationSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid rider coordinates",
            },
        });
    }

    req.body = result.data;
    next();
}