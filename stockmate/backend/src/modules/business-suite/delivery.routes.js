import {Router} from "express";import * as c from "./business.controller.js";import {authenticate,authorize} from "../../middleware/auth.middleware.js";
const r=Router();r.use(authenticate,authorize("DELIVERY_PERSONNEL"));r.get("/assignments",c.myAssignments);r.patch("/assignments/:id",c.updateAssignment);export default r;
