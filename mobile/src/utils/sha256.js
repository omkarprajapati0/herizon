// Minimal SHA-256 (pure JS) used to hash safety PINs at rest. Local hashing
// protects the PIN value itself; the authoritative hash/salt columns live in
// the profiles table under Row Level Security.

function rotr(n, x) {
  return (x >>> n) | (x << (32 - n));
}

export function sha256(ascii) {
  const utf8 = unescape(encodeURIComponent(ascii));
  const words = [];
  let asciiBitLength = utf8.length * 8;
  let hash = [];
  const k = [];
  let primeCounter = 0;

  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate += 1) {
    if (!isComposite[candidate]) {
      k[primeCounter] = (candidate ** (1 / 2) * 4294967296) | 0;
      for (let multiple = candidate * candidate; multiple < 313; multiple += candidate) {
        isComposite[multiple] = true;
      }
      primeCounter += 1;
    }
  }

  utf8 += String.fromCharCode(0x80);
  while (utf8.length % 4) utf8 += String.fromCharCode(0);
  for (let i = 0; i < utf8.length; i += 4) {
    words.push(
      (utf8.charCodeAt(i) << 24) |
      (utf8.charCodeAt(i + 1) << 16) |
      (utf8.charCodeAt(i + 2) << 8) |
      utf8.charCodeAt(i + 3),
    );
  }
  words.push(0);
  words.push((asciiBitLength / 4294967296) | 0);
  words.push(asciiBitLength | 0);

  for (let j = 0; j < k.length; j += 1) hash[j] = k[j];

  for (let i = 0; i < words.length; ) {
    const w = words.slice(i, i += 16);
    const oldHash = hash.slice(0);
    hash = hash.slice(0, 8);

    for (let round = 0; round < 64; round += 1) {
      const w15 = w[round - 15];
      const w2 = w[round - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 = hash[7] +
        (rotr(18, e) ^ rotr(3, e) ^ (e >> 6)) + // s1
        (((e & hash[5]) ^ (~e & hash[6])) + k[round]) + // ch
        (w[round] = round < 16 ? w[round] : (
          w[round - 16] +
          (rotr(7, w15) ^ rotr(18, w15) ^ (w15 >>> 3)) + // s0
          w[round - 7] +
          (rotr(17, w2) ^ rotr(19, w2) ^ (w2 >>> 10)) // s1
        ) | 0);
      const temp2 = (rotr(2, a) ^ rotr(13, a) ^ rotr(22, a)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
    }

    for (let j = 0; j < 8; j += 1) {
      hash[j] = (hash[j] + oldHash[j]) | 0;
    }
  }

  let result = '';
  for (let i = 0; i < 8; i += 1) {
    for (let j = 3; j >= 0; j -= 1) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += ((b >> 4).toString(16)) + ((b & 15).toString(16));
    }
  }
  return result;
}

export function pinHash(pin, salt) {
  return sha256(`${salt}:${pin}`);
}
