export const ORDER_STATUS = Object.freeze({
    PLACED: "PLACED",
    ACCEPTED: "ACCEPTED",
    READY: "READY",
    PICKED_UP: "PICKED_UP",
    DELIVERED: "DELIVERED",
    CANCELLED: "CANCELLED",
});

const transitions = {
    PLACED: ["ACCEPTED", "CANCELLED"],
    ACCEPTED: ["READY", "CANCELLED"],
    READY: ["PICKED_UP"],
    PICKED_UP: ["DELIVERED"],
    DELIVERED: [],
    CANCELLED: [],
};

export function canTransition(currentStatus, nextStatus) {
    return transitions[currentStatus]?.includes(nextStatus) ?? false;
}