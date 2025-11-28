const mongoose = require("mongoose");

const ModuleSchema = new mongoose.Schema({
  titre: { type: String, required: true },
  lecons: [{ type: mongoose.Schema.Types.ObjectId, ref: "Lecon" , default : [] }]
});

module.exports = mongoose.model("Module", ModuleSchema);
