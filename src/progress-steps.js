export const STEPS = ["start", "draw", "analyze", "evaluate"];

/**
 * Current step of the workflow, derived from the app state:
 * no starting point and no route -> "start", starting point but no route -> "draw",
 * route drawn -> "analyze", analysis available -> "evaluate".
 */
export function getCurrentStep({ startingPointChosen, routeCount, hasAnalysis }) {
  if (hasAnalysis) return "evaluate";
  if (routeCount > 0) return "analyze";
  if (startingPointChosen) return "draw";
  return "start";
}
