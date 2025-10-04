import { RequestHandler } from "express";
import User from "../models/userSchema";

const home: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId; // From JWT token
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Unauthorized error' 
      });
    }

    // Fetch full user data from database
    const user = await User.findById(userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    res.status(200).json({ 
      success: true, 
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        isOnline: user.isOnline
      }
    });
  } catch (error: any) {
    console.error('home page error', error.message);
    return res.status(500).json({ 
      success: false, 
      message: 'Internal Server Error' 
    });
  }
};

export { home };