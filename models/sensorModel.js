import mongoose from "mongoose";

const sensorSchema = new mongoose.Schema({
  ts: {
    type: Date,
    default: Date.now,
    index: true,
  },

  tempamb: { type: Number, required: true }, // °C
  rh: { type: Number, required: true }, // %

  temppv1: { type: Number, required: true }, // °C
  temppv2: { type: Number, required: true }, // °C
  temppv3: { type: Number, required: true }, // °C

  irr: { type: Number, required: true }, // W/m2
  voltage: { type: Number, required: true }, // V
  current: { type: Number, required: true }, // A

  device_id: {
    type: String,
    default: "esp32",
  },
});

const Reading = mongoose.model("Reading", sensorSchema);
export default Reading;
