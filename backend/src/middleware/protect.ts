import { RequestHandler } from "express";
import jwt from "jsonwebtoken";

const protect: RequestHandler = async (req, res, next) => {
  try {
    const { token } = req.cookies;
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "Unauthorized token not provided" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
    req.user = decoded;
    next();
  } catch (error: any) {
    console.error("authorization error something went wrong", error.message);
  }
};

export default protect;
