
import jwt from "jsonwebtoken";
import { ApiError } from "../utils/ApiError.js";

export const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
        return next(
            new ApiError(401, "Authentication required")
        );
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (
            typeof decoded !== "object" ||
            !decoded.sub ||
            !decoded.role
        ) {
            throw new Error("Invalid token payload");
        }

        req.user = {
            id: decoded.sub,
            role: decoded.role,
        };

        next();
    } catch {
        next(new ApiError(401, "Invalid or expired token"));
    }
};
