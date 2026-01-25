const { spawn } = require("child_process");
const path = require("path");

function runTracker() {
  const scriptPath = path.join(__dirname, "app.py");

  console.log("Starting Python price tracker...");

  const python = spawn("python", [scriptPath], {
    stdio: "inherit",
    shell: true,
  });

  python.on("close", (code) => {
    console.log(`Python tracker exited with code: ${code}`);
  });

  python.on("error", (err) => {
    console.error("Failed to start Python tracker:", err);
  });
}

module.exports = runTracker;
