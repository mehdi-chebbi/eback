const express = require("express");
const router = express.Router();
const { AddLecon , deleteLecon,updateLecon,getLeconByIdModule,getLeconById } = require("../controllers/LeconController");
const { protect } = require("../middlewares/authMiddleware");
// Route pour ajouter un module
router.post("/AddLecon/:ModuleId",protect, AddLecon);
router.delete("/deleteLecon/:moduleId/:leconId",protect, deleteLecon);
router.put("/updatelecons/:leconId",protect, updateLecon);
router.get("/:moduleId/lecons/:leconId",protect, getLeconById);
router.get("/getLeconsByModule/:ModuleId",protect, getLeconByIdModule);
module.exports = router;
