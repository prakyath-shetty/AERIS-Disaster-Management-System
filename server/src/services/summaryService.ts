export const generateSummary = (
  description: string,
  disasterType: string
) => {

  return `
${disasterType.toUpperCase()} INCIDENT

${description.substring(0, 120)}

Immediate attention may be required.
`;
};