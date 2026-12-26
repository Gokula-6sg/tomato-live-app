
import {
    createHmac,
    timingSafeEqual,
} from "node:crypto";

const MAX_TIMESTAMP_AGE_SECONDS = 300;

export function verifyWebhookSignature({
                                           signature,
                                           rawBody,
                                           secret = process.env.PAYMENT_WEBHOOK_SECRET,
                                       }) {
    if (!signature || !rawBody || !secret) {
        return false;
    }

    if (!Buffer.isBuffer(rawBody)) {
        return false;
    }

    const parts = Object.fromEntries(
        signature.split(",").map((part) => {
            const separator = part.indexOf("=");

            if (separator === -1) return ["", ""];

            return [
                part.slice(0, separator).trim(),
                part.slice(separator + 1).trim(),
            ];
        })
    );

    const timestamp = parts.t;
    const receivedSignature = parts.v1;

    if (!timestamp || !receivedSignature) {
        return false;
    }

    if (!/^\d+$/.test(timestamp)) {
        return false;
    }

    const timestampNumber = Number(timestamp);

    if (!Number.isSafeInteger(timestampNumber)) {
        return false;
    }

    const currentTimestamp = Math.floor(Date.now() / 1000);

    if (
        Math.abs(currentTimestamp - timestampNumber) >
        MAX_TIMESTAMP_AGE_SECONDS
    ) {
        return false;
    }

    const expectedSignature = createHmac("sha256", secret)
        .update(`${timestamp}.`)
        .update(rawBody)
        .digest("hex");

    if (!/^[a-fA-F0-9]{64}$/.test(receivedSignature)) {
        return false;
    }

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(receivedSignature, "hex");

    return timingSafeEqual(expectedBuffer, receivedBuffer);
}
