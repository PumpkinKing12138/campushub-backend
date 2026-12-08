import { sign } from "jsonwebtoken";

const userId = process.argv[2]?.trim();
const secret = process.env.JWT_SECRET;
if (!userId || !secret || secret.length < 32) {
  console.error(
    "Provide a student ID argument and JWT_SECRET of at least 32 characters.",
  );
  process.exitCode = 1;
} else {
  // Run only as an administrator. Never expose this signer as a public endpoint.
  console.log(
    sign({}, secret, { algorithm: "HS256", subject: userId, expiresIn: "1h" }),
  );
}
