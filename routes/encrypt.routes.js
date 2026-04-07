import express from "express";
import { encrypt, decrypt, updateRedis } from "../controller/encrypt.controller.js";

const cryptoRoutes = express.Router();

cryptoRoutes.post("/encrypt", encrypt);
cryptoRoutes.post("/decrypt", decrypt);
cryptoRoutes.put("/update-redis", updateRedis);

export default cryptoRoutes;