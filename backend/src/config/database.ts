import mongoose from "mongoose";

const database = async () => {
  try {
    mongoose.connection.on("connected", () => {
      console.log("Database connected successfully ✅");
    });
    await mongoose.connect(process.env.MONGO_URI as string);
  } catch (error: any) {
    console.error("Database connection error", error.message);
  }
};

export default database;
