import { RequestHandler } from "express";
import User, { IUser } from "../models/userSchema";
import generateToken from "../utils/token";
import { ObjectId } from "mongoose";
import bcrypt from "bcrypt";

const register: RequestHandler = async (req, res) => {
  try {
    const { name, email, password }: IUser = req.body;
    if (!name.trim() || !email.trim() || !password.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Please fill the form" });
    }
    const newUser = await new User({
      name: name.trim(),
      email: email.trim(),
      password: password.trim(),
    }).save();

    const users = {
      userId: newUser._id,
    };
    generateToken(res, users.userId);

    res.status(201).json({
      success: true,
      message: "Register successfull",
      newUser: { _id: newUser._id, name: newUser.name, email: newUser.email },
    });
  } catch (error: any) {
    console.error("register error", error.message);
    res.status(500).json({ success: false, message: "Something went wrong!" });
  }
};

const login: RequestHandler = async (req, res) => {
  try {
    const { email, password }: IUser = req.body;
    if (!email.trim() || !password.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Please fill the form" });
    }
    const user = await User.findOne({ email });
    
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "User not found" });
    }

    const decodedPassword = await bcrypt.compare(password, user.password);
    if (!decodedPassword) {
      return res
        .status(401)
        .json({ success: false, message: "Invlid password" });
    }

    const users = {
      userId: user._id,
    };

    generateToken(res, users.userId);

    res.status(200).json({
      success: true,
      message: "Login successfull",
      user: { _id: user._id, name: user.name, email: user.email },
    });
  } catch (error: any) {
    console.error("register error", error.message);
    res.status(500).json({ success: false, message: "Something went wrong!" });
  }
};

const logout: RequestHandler = async (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: false,
    });

    res.status(200).json({ success: true, message: "Logout successfull" });
  } catch (error: any) {
    console.error("register error", error.message);
    res.status(500).json({ success: false, message: "Something went wrong!" });
  }
};

export { register, login, logout };
