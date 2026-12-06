// resources/js/Utils/formatPrice.js

/**
 * Format a numeric value as a currency string with comma thousands separators.
 *
 * Examples (default options):
 *   1000     → ₱1,000
 *   15000    → ₱15,000
 *   1234.99  → ₱1,234.99
 *   1234.5   → ₱1,234.50
 *   0        → ₱0
 *   null     → ₱0
 *   undefined→ ₱0
 *
 * @param {number|string|null|undefined} value
 * @param {object} options
 * @param {string} options.symbol          - Currency symbol (default: '₱')
 * @param {number} options.decimals        - Max decimal places (default: 2)
 * @param {boolean} options.alwaysDecimals - Always show `decimals` places (default: false)
 */
export function formatPrice(value, options = {}) {
    const {
        symbol = '₱',
        decimals = 2,
        alwaysDecimals = false,
    } = options;

    const parsed = Number(value);
    const num = Number.isFinite(parsed) ? parsed : 0;

    const hasFraction = Math.abs(num % 1) > 0;
    const minFrac = alwaysDecimals || hasFraction ? decimals : 0;

    return `${symbol}${num.toLocaleString('en-PH', {
        minimumFractionDigits: minFrac,
        maximumFractionDigits: decimals,
    })}`;
}

export default formatPrice;
