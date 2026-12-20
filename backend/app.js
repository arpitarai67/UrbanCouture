import express from 'express'
import cookieParser from 'cookie-parser';
import cors from 'cors'
import authRoutes from './src/routes/auth.routes.js'
import productRoutes from './src/routes/products.routes.js'
import cartRoutes from './src/routes/cart.routes.js'
import { authenticate } from './src/middleware/authenticate.js';
import wishlistRoutes from "./src/routes/wishlist.routes.js";
import accountRoutes from "./src/routes/account.route.js"
import addressRoutes from "./src/routes/address.route.js"
import orderRoutes from './src/routes/order.routes.js';
import adminRoutes from "./src/routes/admin.routes.js";
import { authorize } from "./src/middleware/authorize.js";

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));

app.use(cookieParser());  

app.use(express.json());

app.use("/api/auth", authRoutes);

app.use("/api/products", productRoutes);

app.use("/api/cart", authenticate, cartRoutes);

app.use("/api/wishlist", authenticate, wishlistRoutes);

app.use("/api/account", authenticate, accountRoutes);

app.use("/api/addresses", authenticate, addressRoutes);

app.use("/api/orders", authenticate, orderRoutes);

app.use("/api/admin", authenticate, authorize("admin"), adminRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Urban Couture API is running",
  });
});

export default app
