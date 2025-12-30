const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const runTracker = require("./runTracker");

const app = express();
const PORT = 5000;

app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

// MongoDB Connection
mongoose
  .connect("mongodb+srv://23211a05l8:1234@cluster0.bfdje2e.mongodb.net/amazon_price_tracker")
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.log("MongoDB Error:", err));

// User Schema
const userSchema = new mongoose.Schema({
  username: String,
  fullName: String,
  email: { type: String, required: true },
  picture: String,
  password: String, // "google-oauth", placeholder
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model("User", userSchema);
// SIGNUP API (Create new user)
app.post("/api/signup", async (req, res) => {
  try {
    const { username, fullName, email, password } = req.body;

    if (!username || !fullName || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Check if user already exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(409).json({ message: "User already exists" });
    }

    // Create new user
    user = new User({
      username,
      fullName,
      email,
      password,
    });

    await user.save();

    res.status(201).json({ message: "Signup successful", user });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Normal Login API
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  let user = await User.findOne({ email });
  if (!user)
    return res.status(404).json({ message: "User not found" });

  if (password !== user.password)
    return res.status(401).json({ message: "Incorrect password" });
  runTracker();
  return res.status(200).json({ message: "Login successful", user });
});

// GOOGLE LOGIN API — SAVE USER IN DB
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

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
