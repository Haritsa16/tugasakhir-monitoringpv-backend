import express from "express";
import dotenv from "dotenv";
import cron from "node-cron";

import connectDB from "./db.js";
import Reading from "./models/sensorModel.js";

dotenv.config();

const app = express();
await connectDB();

app.use(express.json({ limit: "1mb" }));

/* =======================
   CORS
======================= */
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

/* =======================
   HEALTH CHECK
======================= */
app.get("/", (req, res) => {
  res.json({ message: "Backend Running" });
});

/* =======================
   POST DATA (ESP32)
======================= */
app.post("/api/readings", async (req, res) => {
  try {
    const data = new Reading({
      ts: req.body.ts ? new Date(req.body.ts) : new Date(),
      tempamb: Number(req.body.tempamb),
      rh: Number(req.body.rh),
      temppv1: Number(req.body.temppv1),
      temppv2: Number(req.body.temppv2),
      temppv3: Number(req.body.temppv3),
      irr: Number(req.body.irr),
      voltage: Number(req.body.voltage),
      current: Number(req.body.current),
      device_id: req.body.device_id,
    });

    for (const k of [
      "tempamb",
      "rh",
      "temppv1",
      "temppv2",
      "temppv3",
      "irr",
      "voltage",
      "current",
    ]) {
      if (Number.isNaN(data[k])) {
        return res.status(400).json({ error: `Invalid ${k}` });
      }
    }

    await data.save();
    res.status(201).json({
      message: "Data PV tersimpan",
      power: data.voltage * data.current,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

/* =======================
   GET HISTORY (PAGINATED)
======================= */
app.get("/api/readings", async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1"), 1);
    const limit = Math.min(parseInt(req.query.limit || "50"), 100);
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      Reading.find().sort({ ts: -1 }).skip(skip).limit(limit).lean(),
      Reading.countDocuments(),
    ]);

    res.json({
      page,
      limit,
      totalData: total,
      totalPages: Math.ceil(total / limit),
      data,
    });
  } catch (err) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

/* =======================
   GET LAST READING
======================= */
app.get("/api/readings/last", async (req, res) => {
  try {
    const last = await Reading.findOne().sort({ ts: -1 }).lean();
    if (!last) return res.status(404).json({ error: "No data" });
    res.json(last);
  } catch (err) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

/* =======================
   CRON CLEANUP (30 DAYS)
======================= */
cron.schedule("0 0 * * *", async () => {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);
  await Reading.deleteMany({ ts: { $lt: cutoff } });
});

/* =======================
   START SERVER
======================= */
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
