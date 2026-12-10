// Estimated BMI for people with limb loss.
// Segment mass fractions: Osterkamp LK (1995), J Am Diet Assoc 95(2):215-218.
// Residual-limb method: Mozumdar A, Roy SK (2004), Am J Clin Nutr 80(4):868-875.
// Mirrors the iOS app's src/bmiCalc.ts (docotia-gif/AmputeeBMI).

// Osterkamp segment mass fractions, % of total body weight.
const SEGMENTS = {
  foot: 1.5,
  lowerLeg: 4.4,
  thigh: 10.1,
  hand: 0.7,
  forearm: 1.6,
  upperArm: 2.7
};

const DEFAULT_REMAINING = 0.5; // midpoint when the user doesn't set a residual value

// Mass lost to an amputation, % of total body weight, for one limb.
// `remaining` = share (0-1) of the partly amputated segment still present.
function lostPercent(level, remaining = DEFAULT_REMAINING) {
  const lost = 1 - Math.min(1, Math.max(0, remaining));
  switch (level) {
    case 'foot': return SEGMENTS.foot;
    case 'BKA':  return SEGMENTS.foot + SEGMENTS.lowerLeg * lost;
    case 'AKA':  return SEGMENTS.foot + SEGMENTS.lowerLeg + SEGMENTS.thigh * lost;
    case 'hand': return SEGMENTS.hand;
    case 'BE':   return SEGMENTS.hand + SEGMENTS.forearm * lost;
    case 'AE':   return SEGMENTS.hand + SEGMENTS.forearm + SEGMENTS.upperArm * lost;
    default:     return 0; // 'none'
  }
}

// Levels whose loss depends on the residual-limb value.
const PARTIAL_LEVELS = ['BKA', 'AKA', 'BE', 'AE'];

// limbs     = { legLeft, legRight, armLeft, armRight } — level keys
//             ("none" / "AKA" / "BKA" / "foot" for legs; "none" / "AE" / "BE" / "hand" for arms)
// remaining = { legLeft, legRight, armLeft, armRight } — 0-1 per limb (optional)
function calculateCorrectedBMI({ heightCm, weightKg, limbs, remaining = {} }) {
  let totalPercent = 0;
  for (const key of Object.keys(limbs)) {
    totalPercent += lostPercent(limbs[key], remaining[key]);
  }
  const missingFraction = totalPercent / 100;

  const estimatedFullWeight = weightKg / (1 - missingFraction);
  const heightM = heightCm / 100;
  const standardBMI = weightKg / (heightM * heightM);
  const estimatedBMI = estimatedFullWeight / (heightM * heightM);

  return {
    standardBMI: Math.round(standardBMI * 10) / 10,
    correctedBMI: Math.round(estimatedBMI * 10) / 10, // shown as "Estimated BMI"
    estimatedFullWeight: Math.round(estimatedFullWeight * 10) / 10,
    missingFraction
  };
}

function interpretBMI(bmi) {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Normal weight";
  if (bmi < 30) return "Overweight";
  return "Obese";
}

function formatResult(result) {
  const category = interpretBMI(result.correctedBMI);
  const pct = (result.missingFraction * 100).toFixed(1);
  const explanation = `This is an ESTIMATE. Your measured weight does not include about ${pct}% of total body mass that the missing limb segment(s) typically represent. Estimated BMI adds that mass back using population-average segment proportions (Osterkamp, 1995) and your estimated residual-limb length. Actual body composition varies between individuals, so the true value may differ.`;

  return {
    standardBMI: result.standardBMI.toFixed(1),
    correctedBMI: result.correctedBMI.toFixed(1),
    category,
    explanation
  };
}
