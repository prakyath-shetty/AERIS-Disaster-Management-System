import EscalationRule from "../models/EscalationRule.js";
// Assuming an Incident type or Model is available in scope or passed as an argument
// For this example, we'll assume 'incident' has: status: string, createdAt: Date, escalatedTo: string | null

/**
 * Calculates the time difference in minutes between two dates.
 * @param start The starting date.
 * @param end The ending date (usually now).
 * @returns Minutes elapsed.
 */
const calculateTimeDifferenceInMinutes = (start: Date): number => {
    if (!start) return Infinity;
    return Math.floor((new Date().getTime() - start.getTime()) / (1000 * 60));
};

/**
 * Checks if an incident requires escalation based on predefined rules.
 * @param incident The incident object to check. Must contain status, createdAt, and a field indicating current escalation status/target.
 * @returns An object detailing whether escalation is needed and the reason.
 */
export async function checkEscalation(incident: {
    status: string; // e.g., 'open', 'resolved'
    createdAt: Date;
    disasterType:string;
    severity:"low"|"medium"|"high"|"critical";
    // Assuming a way to track if it was escalated previously, perhaps by checking an associated field or the incident object itself.
    currentEscalateTarget?: string | null; 
}): Promise<{
    shouldEscalate: boolean;
    escalateTo: string | null;
    reason: string;
}> {
    // 1. Skip if status is resolved.
    if (incident.status === 'resolved') {
        return { shouldEscalate: false, escalateTo: null, reason: "Incident is already resolved." };
    }

    // 2. Skip if already escalated to a target provided by the rules engine (or if currentEscalateTarget exists and is populated)
    if (incident.currentEscalateTarget) {
        return { shouldEscalate: false, escalateTo: incident.currentEscalateTarget, reason: "Incident has already been escalated." };
    }

    // 3. Find matching EscalationRule by disasterType and severity.
    try {
        const rules = await EscalationRule.find({
            disasterType: incident['disasterType'] as string, // Assuming the incident object passed here contains disasterType
            severity: incident['severity'] as 'low' | 'medium' | 'high' | 'critical',
            active: true
        }).sort({ escalationAfterMinutes: 1 });

        if (rules.length === 0) {
             return { shouldEscalate: false, escalateTo: null, reason: "No active escalation rules found for this combination of Disaster Type and Severity." };
        }

        // Check the rule with the shortest delay first (since they are sorted ascendingly by minutes)
        const matchingRule = rules[0]; 

        if (!matchingRule) {
             return { shouldEscalate: false, escalateTo: null, reason: "Could not find a suitable escalation rule." };
        }

        // 4. Calculate minutes since incident.createdAt.
        const minutesElapsed = calculateTimeDifferenceInMinutes(incident.createdAt);

        if (minutesElapsed >= matchingRule.escalationAfterMinutes) {
            // Trigger condition met
            return { 
                shouldEscalate: true, 
                escalateTo: matchingRule.escalateTo, 
                reason: `Triggered by rule: Escalates after ${matchingRule.escalationAfterMinutes} minutes.` 
            };
        } else {
            // Not enough time passed yet
            const timeLeft = Math.ceil(matchingRule.escalationAfterMinutes - minutesElapsed);
             return { 
                shouldEscalate: false, 
                escalateTo: null, 
                reason: `Not enough time elapsed. Needs ${timeLeft} more minutes to trigger escalation (${matchingRule.escalationAfterMinutes} min required).` 
            };
        }

    } catch (error) {
        console.error("Error during escalation check:", error);
        return { shouldEscalate: false, escalateTo: null, reason: "An internal error occurred while checking for escalation rules." };
    }
}