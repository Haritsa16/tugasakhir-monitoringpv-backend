import mongoose from "mongoose";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: "Enviro-Power", // 🔥 FIX FINAL
    });

    console.log("✅ Connected DB:", mongoose.connection.name);
  } catch (err) {
    console.error("MongoDB error:", err);
    process.exit(1);
  }
};

export default connectDB;
