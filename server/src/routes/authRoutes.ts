import express from "express";
import {
  registerAuthority,
  loginAuthority,
  getAuthorities,
  deleteAuthority,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";
import User from "../models/User.js";
const router = express.Router();

router.post(
  "/register",
  protect,
  authorize("admin"),
  registerAuthority
);
router.post(
  "/login",
  loginAuthority
);
router.get(
  "/authorities",
  protect,
  authorize("admin"),
  getAuthorities
);
router.delete(
  "/authorities/:id",
  protect,
  authorize("admin"),
  deleteAuthority
);
router.get("/test-user", async (req, res) => {
  const user = await User.findOne({
    email: "officer@aeris.gov.in",
  });

  res.json(user);
});

export default router;