function randInt(min, max) {
  // Convert to numbers and ensure they're valid
  const numMin = Number(min);
  const numMax = Number(max);
  
  // Check for NaN
  if (isNaN(numMin) || isNaN(numMax)) {
    console.warn(`⚠️ Warning: Invalid min/max values (${min}, ${max}). Using defaults [1, 10].`);
    return Math.floor(Math.random() * 10) + 1;
  }
  
  // Ensure proper order
  const actualMin = Math.min(numMin, numMax);
  const actualMax = Math.max(numMin, numMax);
  
  return Math.floor(Math.random() * (actualMax - actualMin + 1)) + actualMin;
}

function randString(len, charset = 'abcdefghijklmnopqrstuvwxyz') {
  const length = Number(len);
  if (isNaN(length) || length <= 0) {
    console.warn(`⚠️ Warning: Invalid string length (${len}). Using default 5.`);
    return randString(5, charset);
  }
  
  let s = '';
  for (let i = 0; i < length; i++) {
    s += charset[Math.floor(Math.random() * charset.length)];
  }
  return s;
}

module.exports = { randInt, randString };
