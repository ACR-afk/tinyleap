// CDC-based developmental milestones for daycare (birth to 5 years)
// age_min / age_max in months

const MILESTONES = [
  // 0–3 months
  { category: 'Social', title: 'Smiles at people', age_min: 0, age_max: 3 },
  { category: 'Social', title: 'Calms when spoken to or picked up', age_min: 0, age_max: 3 },
  { category: 'Communication', title: 'Makes cooing sounds', age_min: 0, age_max: 3 },
  { category: 'Communication', title: 'Turns head toward sounds', age_min: 0, age_max: 3 },
  { category: 'Gross Motor', title: 'Holds head up during tummy time', age_min: 0, age_max: 3 },
  { category: 'Gross Motor', title: 'Stretches and kicks legs', age_min: 0, age_max: 3 },
  { category: 'Cognitive', title: 'Watches faces closely', age_min: 0, age_max: 3 },

  // 3–6 months
  { category: 'Gross Motor', title: 'Rolls from tummy to back', age_min: 3, age_max: 6 },
  { category: 'Gross Motor', title: 'Pushes up on arms during tummy time', age_min: 3, age_max: 6 },
  { category: 'Social', title: 'Smiles spontaneously', age_min: 3, age_max: 6 },
  { category: 'Social', title: 'Recognizes familiar people', age_min: 3, age_max: 6 },
  { category: 'Communication', title: 'Laughs out loud', age_min: 3, age_max: 6 },
  { category: 'Communication', title: 'Babbles and makes sounds', age_min: 3, age_max: 6 },
  { category: 'Cognitive', title: 'Reaches for and grasps toys', age_min: 3, age_max: 6 },
  { category: 'Cognitive', title: 'Brings hands to mouth', age_min: 3, age_max: 6 },

  // 6–9 months
  { category: 'Gross Motor', title: 'Sits without support', age_min: 6, age_max: 9 },
  { category: 'Gross Motor', title: 'Gets into crawling position', age_min: 6, age_max: 9 },
  { category: 'Social', title: 'Responds to own name', age_min: 6, age_max: 9 },
  { category: 'Social', title: 'Shows anxiety around strangers', age_min: 6, age_max: 9 },
  { category: 'Communication', title: 'Babbles with consonants (ba, da, ma)', age_min: 6, age_max: 9 },
  { category: 'Fine Motor', title: 'Transfers objects hand to hand', age_min: 6, age_max: 9 },
  { category: 'Cognitive', title: 'Looks for a dropped object', age_min: 6, age_max: 9 },

  // 9–12 months
  { category: 'Gross Motor', title: 'Pulls to a standing position', age_min: 9, age_max: 12 },
  { category: 'Gross Motor', title: 'Cruises along furniture', age_min: 9, age_max: 12 },
  { category: 'Gross Motor', title: 'Crawls on hands and knees', age_min: 9, age_max: 12 },
  { category: 'Social', title: 'Waves bye-bye', age_min: 9, age_max: 12 },
  { category: 'Social', title: 'Plays peek-a-boo', age_min: 9, age_max: 12 },
  { category: 'Communication', title: 'Says "mama" and "dada" specifically', age_min: 9, age_max: 12 },
  { category: 'Communication', title: 'Understands "no"', age_min: 9, age_max: 12 },
  { category: 'Fine Motor', title: 'Pincer grasp (picks up small objects)', age_min: 9, age_max: 12 },

  // 12–18 months
  { category: 'Gross Motor', title: 'Walks independently', age_min: 12, age_max: 18 },
  { category: 'Gross Motor', title: 'Begins to run', age_min: 12, age_max: 18 },
  { category: 'Social', title: 'Points to show interest', age_min: 12, age_max: 18 },
  { category: 'Social', title: 'Plays alongside others (parallel play)', age_min: 12, age_max: 18 },
  { category: 'Communication', title: 'Says 10+ words', age_min: 12, age_max: 18 },
  { category: 'Communication', title: 'Points to body parts when named', age_min: 12, age_max: 18 },
  { category: 'Fine Motor', title: 'Stacks 2–3 blocks', age_min: 12, age_max: 18 },
  { category: 'Cognitive', title: 'Uses spoon and cup', age_min: 12, age_max: 18 },

  // 18–24 months
  { category: 'Gross Motor', title: 'Climbs onto furniture', age_min: 18, age_max: 24 },
  { category: 'Gross Motor', title: 'Kicks a ball', age_min: 18, age_max: 24 },
  { category: 'Social', title: 'Shows defiance (says "no")', age_min: 18, age_max: 24 },
  { category: 'Social', title: 'Shows affection spontaneously', age_min: 18, age_max: 24 },
  { category: 'Communication', title: 'Uses 2-word phrases ("more milk")', age_min: 18, age_max: 24 },
  { category: 'Communication', title: 'Vocabulary of 50+ words', age_min: 18, age_max: 24 },
  { category: 'Fine Motor', title: 'Scribbles with crayon', age_min: 18, age_max: 24 },
  { category: 'Cognitive', title: 'Sorts shapes and colors', age_min: 18, age_max: 24 },
  { category: 'Cognitive', title: 'Simple pretend play', age_min: 18, age_max: 24 },

  // 24–36 months (2–3 years)
  { category: 'Gross Motor', title: 'Jumps with both feet', age_min: 24, age_max: 36 },
  { category: 'Gross Motor', title: 'Walks up and down stairs', age_min: 24, age_max: 36 },
  { category: 'Social', title: 'Takes turns in simple games', age_min: 24, age_max: 36 },
  { category: 'Social', title: 'Shows empathy (comforts upset friends)', age_min: 24, age_max: 36 },
  { category: 'Communication', title: 'Uses 3-word sentences', age_min: 24, age_max: 36 },
  { category: 'Communication', title: 'Asks "why" and "what" questions', age_min: 24, age_max: 36 },
  { category: 'Fine Motor', title: 'Draws circles and lines', age_min: 24, age_max: 36 },
  { category: 'Cognitive', title: 'Understands 2-step instructions', age_min: 24, age_max: 36 },
  { category: 'Cognitive', title: 'Recognizes and names familiar objects in books', age_min: 24, age_max: 36 },

  // 36–48 months (3–4 years)
  { category: 'Gross Motor', title: 'Hops on one foot', age_min: 36, age_max: 48 },
  { category: 'Gross Motor', title: 'Catches a bounced ball', age_min: 36, age_max: 48 },
  { category: 'Social', title: 'Cooperative play with other children', age_min: 36, age_max: 48 },
  { category: 'Social', title: 'Understands "mine" and "yours"', age_min: 36, age_max: 48 },
  { category: 'Communication', title: 'Tells stories and talks about experiences', age_min: 36, age_max: 48 },
  { category: 'Communication', title: 'Speaks clearly enough for strangers to understand', age_min: 36, age_max: 48 },
  { category: 'Fine Motor', title: 'Uses scissors', age_min: 36, age_max: 48 },
  { category: 'Cognitive', title: 'Counts to 10', age_min: 36, age_max: 48 },
  { category: 'Cognitive', title: 'Names colors correctly', age_min: 36, age_max: 48 },

  // 48–60 months (4–5 years)
  { category: 'Gross Motor', title: 'Skips and hops', age_min: 48, age_max: 60 },
  { category: 'Gross Motor', title: 'Pumps on a swing', age_min: 48, age_max: 60 },
  { category: 'Social', title: 'Follows rules in group games', age_min: 48, age_max: 60 },
  { category: 'Social', title: 'Distinguishes real from make-believe', age_min: 48, age_max: 60 },
  { category: 'Communication', title: 'Speaks in full sentences', age_min: 48, age_max: 60 },
  { category: 'Communication', title: 'Knows most letters of the alphabet', age_min: 48, age_max: 60 },
  { category: 'Fine Motor', title: 'Writes some letters and numbers', age_min: 48, age_max: 60 },
  { category: 'Cognitive', title: 'Counts 10 objects correctly', age_min: 48, age_max: 60 },
  { category: 'Cognitive', title: 'Copies simple shapes (triangle, square)', age_min: 48, age_max: 60 },
]

module.exports = MILESTONES
