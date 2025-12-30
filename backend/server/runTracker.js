const { spawn } = require("child_process");
const path = require("path");

function runTracker() {
  const scriptPath = path.join(__dirname, "app.py");

  const python = spawn("python", [scriptPath], {
    stdio: "inherit",   // 👈 print directly into VS Code terminal
    shell: true,
  });

  python.on("close", (code) => {
    console.log(`app.py exited with code: ${code}`);
  });
}

module.exports = runTracker;
