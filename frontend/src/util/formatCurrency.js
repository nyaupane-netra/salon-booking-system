/**
 * Format currency value to USD
 * @param {number} amount - The amount to format
 * @returns {string} Formatted currency string (e.g., "$100" or "$100.50")
 */
export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return "$0";
  }
  // Format to 2 decimal places if needed
  const formattedAmount = Number(amount).toFixed(2);
  // Remove trailing zeros and decimal point if not needed
  const cleanAmount = formattedAmount.replace(/\.?0+$/, '');
  return `$${cleanAmount}`;
};

/**
 * Format currency value to USD with thousands separator
 * @param {number} amount - The amount to format
 * @returns {string} Formatted currency string (e.g., "$1,000" or "$1,000.50")
 */
export const formatCurrencyWithCommas = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return "$0";
  }
  const num = Number(amount);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
};

export default formatCurrency;

