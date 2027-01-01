// Isolated left-to-right, so the sign stays in front of the amount inside Hebrew text.
const isolate = (text) => `\u2066${text}\u2069`;

export const formatShekels = (value) =>
  isolate(`${value < 0 ? '-' : ''}₪${Math.abs(value || 0).toLocaleString()}`);

export const formatSigned = (value) =>
  value > 0 ? isolate(`+₪${value.toLocaleString()}`) : formatShekels(value);
