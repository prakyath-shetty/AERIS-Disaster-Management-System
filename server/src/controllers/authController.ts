
import jwt from "jsonwebtoken";
import type{ Request, Response } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

export const registerAuthority = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      name,
      phone,
      email,
      password,
    } = req.body;

    const existingUser = await User.findOne({
      email,
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Authority already exists",
      });
    }

    const hashedPassword =
      await bcrypt.hash(password, 10);

    const authority = await User.create({
      name,
      phone,
      email,
      password: hashedPassword,
      role: "authority",
    });

    res.status(201).json({
      success: true,
      data: authority,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
};
export const loginAuthority = async (
  req: Request,
  res: Response
) => {
  try {
    const { email, password } = req.body;

   console.log("Email received:", email);

const allUsers = await User.find();

console.log("All users:", allUsers);

const user = await User.findOne({
  email: email.trim().toLowerCase(),
}).lean();

console.log("USER OBJECT:", user);
console.log("USER PASSWORD:", user?.password);
console.log("User keys:", Object.keys(user?.toObject() || {}));

console.log("User found:", !!user);

console.log("User found:", !!user);

if (user) {
  console.log("DB email:", user.email);
}
    console.log("Login email:", email);
console.log("User found:", !!user);

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid Credentials",
      });
    }
console.log("Password from request:", password);
console.log("Password from DB:", user.password);
    
const isMatch = await bcrypt.compare(
      password,
      user.password
    );
    console.log("Password match:", isMatch);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid Credentials",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET as string,
      {
        expiresIn: "7d",
      }
    );

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Login Failed",
    });
  }
  
};
export const getAuthorities = async (
  req: Request,
  res: Response
) => {
  try {
    const authorities = await User.find({
      role: {
        $in: ["authority", "admin"],
      },
    }).select("-password");

    res.status(200).json({
      success: true,
      count: authorities.length,
      data: authorities,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch authorities",
    });
  }
};
export const deleteAuthority = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Cannot delete admin",
      });
    }

    await User.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Authority deleted",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Delete failed",
    });
  }
};