// Video visits cost 80% of the consultation fee, rounded to the nearest rupee.
const calculateFee = (consultationFee, visitType) =>
  visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;

module.exports = calculateFee;
