import redis from "../config/redis";

export async function checkRateLimit(
    hourlyLimit: number
): Promise<number> {

    const now = new Date();

    const key =
        `email-rate:${now.getUTCFullYear()}-` +
        `${now.getUTCMonth() + 1}-` +
        `${now.getUTCDate()}-` +
        `${now.getUTCHours()}`;

    const count = await redis.incr(key);

    if (count === 1) {
        await redis.expire(key, 3600);
    }

    if (count <= hourlyLimit) {
        return 0;
    }

    // Email send avvaledu, so count ni back cheyyali
    await redis.decr(key);

    // Next hour varaku wait time
    const nextHour = new Date(now);
    nextHour.setUTCMinutes(60, 0, 0);

    return nextHour.getTime() - now.getTime();
}