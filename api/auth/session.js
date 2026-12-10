import { getSession } from "../../lib/auth.js";

export default async function handler(req, res) {
  const session = getSession(req);
  res.setHeader("Cache-Control", "no-store, max-age=0");
  if (!session) {
    res.status(401).json({ authenticated: false });
    return;
  }
  res.status(200).json({
    authenticated: true,
    username: session.username,
    role: session.role
  });
}
