const roleTransitions = {
    restaurant: {
        ACCEPTED: ["PLACED"],
        READY: ["ACCEPTED"],
    },

    rider: {
        PICKED_UP: ["READY"],
        DELIVERED: ["PICKED_UP"],
    },

    customer: {
        CANCELLED: ["PLACED", "ACCEPTED"],
    },

    admin: {
        ACCEPTED: ["PLACED"],
        READY: ["ACCEPTED"],
        PICKED_UP: ["READY"],
        DELIVERED: ["PICKED_UP"],
        CANCELLED: ["PLACED", "ACCEPTED"],
    },
};

export function canRoleTransition(role, currentStatus, nextStatus) {
    const allowedPreviousStatuses = roleTransitions[role]?.[nextStatus];

    return allowedPreviousStatuses?.includes(currentStatus) ?? false;
}