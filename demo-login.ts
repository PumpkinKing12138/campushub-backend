import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { sign } from "jsonwebtoken";

const student = "user-456";
const endpoint =
  "https://campushub-api-6as5.onrender.com/api/v1/reservations/user/" + student;

async function readSecret(): Promise<string> {
  const input = process.stdin;
  if (!input.isTTY) throw new Error("Interactive terminal required");
  let secret = "";
  input.setRawMode(true);
  try {
    process.stdout.write(
      "Paste the current Render JWT_SECRET (hidden), then press Enter: ",
    );
    for await (const chunk of input.iterator({ destroyOnReturn: false })) {
      for (const char of String(chunk)) {
        if (char === "\u0003" || char === "\u001b")
          throw new Error("Cancelled");
        if (char === "\r" || char === "\n") return secret.trim();
        if (char === "\b" || char === "\u007f") secret = secret.slice(0, -1);
        else if (char >= " ") secret += char;
      }
    }
    throw new Error("No input");
  } finally {
    input.setRawMode(false);
    input.pause();
    process.stdout.write("\n");
  }
}

export async function issueDemoToken(secret: string): Promise<string> {
  if (
    secret.length < 32 ||
    secret.startsWith("mongodb") ||
    secret.split(".").length === 3
  ) {
    throw new Error("Invalid input");
  }
  const token = sign({}, secret, {
    algorithm: "HS256",
    subject: student,
    expiresIn: "1h",
  });
  const result = await fetch(endpoint, {
    headers: { Authorization: "Bearer " + token },
    redirect: "error",
    signal: AbortSignal.timeout(90000),
  });
  if (result.status !== 200 || !Array.isArray(await result.json())) {
    throw new Error("Booking check failed (HTTP " + result.status + ")");
  }
  return token;
}

async function main(): Promise<void> {
  const secret = await readSecret();
  console.log("Checking My Bookings...");
  const token = await issueDemoToken(secret);
  execFileSync(
    join(process.env.SystemRoot ?? "C:\\Windows", "System32", "clip.exe"),
    {
      input: token,
      windowsHide: true,
      stdio: ["pipe", "ignore", "ignore"],
    },
  );
  console.log(
    "Verified: My Bookings HTTP 200. Token copied for user-456 (valid for one hour).",
  );
}

if (require.main === module) {
  main().catch((error: unknown): void => {
    const reason =
      error instanceof Error &&
      /^Booking check failed \(HTTP \d+\)$/.test(error.message)
        ? error.message
        : "Check the terminal, signing key, network and clipboard.";
    console.error(
      "Login failed. Do not paste the clipboard into the website.",
      reason,
    );
    process.exitCode = 1;
  });
}
