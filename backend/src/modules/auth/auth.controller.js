
import argon2 from "argon2";
import jwt from "jsonwebtoken";

import { db } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";

export const register = async (req, res) => {
    const { name, email, password } = req.body;

    const existingUser = await db.orm.public.User
        .whereUnique({ email })
        .first();

    if (existingUser) {
        throw new ApiError(409, "Email already registered");
    }

    const passwordHash = await argon2.hash(password);

    const user = await db.orm.public.User.create({
        name,
        email,
        passwordHash,
        role: "customer",
    });

    res.status(201).json({
        success: true,
        message: "Registration successful",
        data: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
    });
};

export const login = async (req, res) => {
    const { email, password } = req.body;

    const user = await db.orm.public.User
        .whereUnique({ email })
        .first();

    if (!user) {
        throw new ApiError(401, "Invalid email or password");
    }

    const passwordMatches = await argon2.verify(
        user.passwordHash,
        password
    );

    if (!passwordMatches) {
        throw new ApiError(401, "Invalid email or password");
    }

    const token = jwt.sign(
        { role: user.role },
        process.env.JWT_SECRET,
        {
            subject: user.id,
            expiresIn: process.env.JWT_EXPIRES_IN || "1d",
        }
    );

    res.status(200).json({
        success: true,
        message: "Login successful",
        data: {
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
            token,
        },
    });
};
