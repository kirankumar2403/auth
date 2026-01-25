const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const runTracker = require("./runTracker");

const app = express();
const PORT = 5000;

app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

// ---------------- MongoDB Connection ----------------
mongoose
  .connect("mongodb+srv://23211a05l8:1234@cluster0.bfdje2e.mongodb.net/amazon_price_tracker")
  .then(() => {
    console.log("Connected to MongoDB");

    // 🔥 Start Python tracker AFTER DB connects
    runTracker();
  })
  .catch((err) => console.log("MongoDB Error:", err));

// ---------------- User Schema ----------------
const userSchema = new mongoose.Schema({
  username: String,
  fullName: String,
  email: { type: String, required: true },
  picture: String,
  password: String,
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model("User", userSchema);

// ---------------- Product Schema (For Tracker) ---------------- 
const productSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  product_url: { type: String, required: true },
  active: { type: Boolean, default: true },

  last_price: Number,
  last_title: String,
  last_checked: Date,
  last_error: String,
  
  // Price history - array of {price, date} objects
  priceHistory: [{
    price: Number,
    date: { type: Date, default: Date.now }
  }],

  createdAt: { type: Date, default: Date.now }
});

const Product = mongoose.model("Product", productSchema);

// ---------------- Auth APIs ----------------

// Signup
app.post("/api/signup", async (req, res) => {
  try {
    const { username, fullName, email, password } = req.body;

    if (!username || !fullName || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    let user = await User.findOne({ email });
    if (user) {
      return res.status(409).json({ message: "User already exists" });
    }

    user = new User({ username, fullName, email, password });
    await user.save();

    res.status(201).json({ message: "Signup successful", user });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Login
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  let user = await User.findOne({ email });
  if (!user) return res.status(404).json({ message: "User not found" });

  if (password !== user.password)
    return res.status(401).json({ message: "Incorrect password" });

  return res.status(200).json({ message: "Login successful", user });
});

// Google Login
app.post("/api/auth/google", async (req, res) => {
  try {
    const { email, name, picture } = req.body;

    if (!email) return res.status(400).json({ message: "Email missing" });

    let user = await User.findOne({ email });

    if (!user) {
      user = new User({
        email,
        username: name,
        fullName: name,
        picture,
        password: "google-oauth"
      });
      await user.save();
    }

    res.status(200).json({
      message: "Google login success",
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
        picture: user.picture
      }
    });

  } catch (err) {
    res.status(500).json({ message: "DB Error", error: err });
  }
});

// ---------------- Product Tracking API ----------------

// Add product to track
app.post("/api/products", async (req, res) => {
  try {
    console.log("POST /api/products body:", req.body);

    const { userId, product_url, name } = req.body;

    if (!userId || !product_url) {
      return res.status(400).json({
        message: "userId and product_url required",
        received: req.body
      });
    }

    const product = new Product({
      userId,
      product_url,   // 🔥 MATCHES SCHEMA NOW
      active: true
    });

    await product.save();

    res.status(201).json({ message: "Product added for tracking", product });
  } catch (err) {
    console.error("🔥 Add product error FULL:", err);
    res.status(500).json({
      message: "Server error",
      error: err.message
    });
  }
});



// Get all tracked products (for frontend)
app.get("/api/products", async (req, res) => {
  try {
    // Optional: filter by userId from query param or get all
    const userId = req.query.userId;
    const query = userId ? { userId } : {};
    const products = await Product.find(query).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    console.error("Get products error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Get price history for a specific product
app.get("/api/products/:id/history", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({
      productId: product._id,
      productName: product.last_title,
      priceHistory: product.priceHistory || [],
      currentPrice: product.last_price
    });
  } catch (err) {
    console.error("Get price history error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ---------------- Start Server ----------------
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
