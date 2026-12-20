import jwt from "jsonwebtoken";

export const authenticate = (req, res, next) => {
  // 1. Read the token from the cookie
  const token = req.cookies.accessToken;

  // 2. No cookie means not logged in
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  try {
    // 3. Verify signature and expiry
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    // 4. Attach identity to the request for later handlers
    req.user = { id: payload.sub, role: payload.role };

    // 5. Continue to the next function in the chain
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};
