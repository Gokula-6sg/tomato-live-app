
import { Router } from "express";

import {
    register,
    login,
} from "./auth.controller.js";

import {
    registerSchema,
    loginSchema,
} from "./auth.validation.js";

import { validate } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

import { authenticate } from "../../middlewares/auth.middleware.js";

const router = Router();

router.post(
    "/register",
    validate(registerSchema),
    asyncHandler(register)
);

router.post(
    "/login",
    validate(loginSchema),
    asyncHandler(login)
);

router.get("/me", authenticate, (req, res) => {
    res.json({
        success: true,
        data: {
            user: req.user,
        },
    });
});

export default router;
