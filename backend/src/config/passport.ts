import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import pool from "./db";

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            callbackURL: "http://localhost:5000/auth/google/callback",
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const googleId = profile.id;
                const name = profile.displayName;
                const email = profile.emails?.[0]?.value;
                const avatarUrl = profile.photos?.[0]?.value || null;

                if (!email) {
                    return done(new Error("Google email not available"));
                }

                const [rows] = await pool.query(
                    "SELECT * FROM users WHERE google_id = ?",
                    [googleId]
                );

                const users = rows as any[];

                if (users.length > 0) {
                    return done(null, users[0]);
                }

                const [result] = await pool.query(
                    `INSERT INTO users
                    (google_id, name, email, avatar_url)
                    VALUES (?, ?, ?, ?)`,
                    [googleId, name, email, avatarUrl]
                );

                const userId = (result as any).insertId;

                const user = {
                    id: userId,
                    google_id: googleId,
                    name,
                    email,
                    avatar_url: avatarUrl,
                };

                return done(null, user);

            } catch (error) {
                return done(error);
            }
        }
    )
);

passport.serializeUser((user: any, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id: number, done) => {
    try {
        const [rows] = await pool.query(
            "SELECT * FROM users WHERE id = ?",
            [id]
        );

        const users = rows as any[];

        if (users.length === 0) {
            return done(null, false);
        }

        done(null, users[0]);

    } catch (error) {
        done(error);
    }
});

export default passport;