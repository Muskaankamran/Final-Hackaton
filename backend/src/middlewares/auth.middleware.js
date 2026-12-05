import jwt from "jsonwebtoken";

export function authenticateToken(req,res,next){
    const authorization = req.headers.authorization;
    const bearerToken = authorization && authorization.startsWith("Bearer ")
        ? authorization.slice(7)
        : null;
    const token = bearerToken || req.cookies?.token;

    if(!token) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    try{
        if (!process.env.JWT_SECRET) {
            return res.status(500).json({ message: "Authentication service is not configured" });
        }
        req.user = jwt.verify(token, process.env.JWT_SECRET);      
        next()
    }catch{
        res.status(401).json({
            message:"Invalid or expired token"
        })
    }

}
export function requireAdmin(req,res,next){
    if( req.user?.role !== "admin"){
        return res.status(403).json({
            message:"Forbidden"
        })
    }
    next()
}

export function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: "You do not have permission to access this resource" });
        }
        next();
    };
}
