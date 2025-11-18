export const roleMiddleware = (requiredRole) => {
  return (req, res, next) => {
    const userRole = req.user.role; // Assuming req.user is populated with authenticated user's info

    if (userRole !== requiredRole) {
      return res
        .status(403)
        .json({ message: "Access denied: insufficient permissions" });
    }

    next();
  };
};
