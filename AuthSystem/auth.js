// AuthSystem/auth.js
import jwt from "jsonwebtoken";
import pool from "../database/db.js";

export const authenticate = async (req, res, next) => {

    const auth = req.headers.authorization;

    if (!auth || !auth.startsWith("Bearer ")) {

        return res.status(401).json({
            message:"Unauthorized"
        });

    }

    const token = auth.split(" ")[1];

    try{

        const payload = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const [rows] = await pool.execute(

            `SELECT user_id,username,email,role
             FROM users
             WHERE user_id=?`,

            [payload.user_id || payload.id]

        );

        if(rows.length===0){

            return res.status(401).json({
                message:"User not found"
            });

        }

        if (!rows[0].role) {
            return res.status(403).json({
                message:"Role missing"
            });
        }

        req.user=rows[0];

        next();

    }catch(err){

        return res.status(401).json({
            message:"Invalid token"
        });

    }

};

export const requireRole=(...roles)=>{

    return(req,res,next)=>{

        if(!roles.includes(req.user.role)){

            return res.status(403).json({
                message:"Forbidden"
            });

        }

        next();

    }

};

export const verifyToken = authenticate;
export const verifyAdmin = requireRole("admin");