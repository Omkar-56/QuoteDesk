// Small, synthetic training set. One label and a suggested check per issue.
const topics = [
  {
    priority: "High", topic: "Payment dispute",
    action: "Compare payment captures with the order total. Escalate any duplicate or unrecognized charge to billing.",
    examples: [
      "I was charged twice for one order",
      "Two charges on my card for the same purchase",
      "Duplicate payment taken twice",
      "Duplicate charge on my bank statement",
      "Money debited twice but the order failed",
      "Unauthorized charge I did not make this purchase",
      "I do not recognize this transaction on my card",
      "Payment deducted but no order confirmation",
    ],
  },
  {
    priority: "High", topic: "Time-sensitive delivery",
    action: "Check dispatch and tracking immediately. Confirm the deadline before offering delivery options.",
    examples: [
      "Urgent delivery needed before tomorrow",
      "I need my order tomorrow",
      "Package delayed and I need it today for an event",
      "My order must arrive by tomorrow for an exam",
      "Wrong shipping address please change before dispatch",
      "Cancel my order before it ships today",
    ],
  },
  {
    priority: "Normal", topic: "Damaged item",
    action: "Confirm the affected item and request a photo of the damage before checking replacement options.",
    examples: [
      "Sketchbook arrived with a bent cover",
      "Notebook pages are torn and the spine is broken",
      "Pen leaked ink inside the box",
      "Damaged stationery arrived wet",
      "My journal is dented and unusable",
    ],
  },
  {
    priority: "Normal", topic: "Missing or late order",
    action: "Check the carrier scan, delivery address and promised arrival date. Investigate any missing items.",
    examples: [
      "Tracking says delivered but my parcel never arrived",
      "My shipment is late and tracking has not updated",
      "Order missing from my package",
      "Where is my order I have not received it",
      "Parcel lost in transit",
      "One pen is missing from the set",
    ],
  },
  {
    priority: "Normal", topic: "Return or refund",
    action: "Check the purchase date, return eligibility and any existing refund before replying.",
    examples: [
      "I want to return this notebook",
      "Exchange the wrong item sent",
      "Refund still pending after my return",
      "When will my money be refunded",
    ],
  },
  {
    priority: "Low", topic: "Product information",
    action: "Check the product specifications and current stock. Confirm the exact size or variant with the customer.",
    examples: [
      "What paper weight is the A5 notebook",
      "Is the paper suitable for fountain pens",
      "Do you have this planner in blue",
      "When will the journal be back in stock",
      "What size refill fits this pen",
      "How many pages are in this sketchbook",
    ],
  },
];

const stopWords = new Set("i a the an this my it and of in for to is are was with on have me please you".split(" "));
function features(text) {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) || [];
  const terms = words.filter(word => !stopWords.has(word));
  const pairs = terms.slice(1).map((word, i) => terms[i] + " " + word);
  return new Set([...terms, ...pairs]);
}

// Fit inverse document frequency once. Rare words and phrases carry more weight.
const samples = topics.flatMap(({ examples, ...label }) =>
  examples.map(example => ({ label, terms: features(example) })),
);
const frequency = new Map();
for (const { terms } of samples) {
  for (const term of terms) frequency.set(term, (frequency.get(term) || 0) + 1);
}
function vector(terms) {
  const weights = new Map();
  let sum = 0;
  for (const term of terms) {
    if (!frequency.has(term)) continue;
    const weight = 1 + Math.log((samples.length + 1) / (frequency.get(term) + 1));
    weights.set(term, weight);
    sum += weight * weight;
  }
  for (const [term, weight] of weights) weights.set(term, weight / Math.sqrt(sum));
  return weights;
}
const model = samples.map(sample => ({label: sample.label, weights: vector(sample.terms)}));

export function triage(ticket) {
  const input = vector(features(ticket.subject + " " + ticket.description));
  const scores = new Map();
  for (const { label, weights } of model) {
    let score = 0, matches = 0;
    for (const [term, weight] of weights) {
      if (!input.has(term)) continue;
      score += weight * input.get(term);
      if (!term.includes(" ")) matches++;
    }
    if (matches >= 2 && score > (scores.get(label) || 0)) scores.set(label, score);
  }
  const [best, next] = [...scores].sort((a,b) => b[1] - a[1]);
  if (!best || best[1] < 0.32 || (next && best[1] - next[1] < 0.06)) {
    return {priority:"Review",topic:"Unclear issue",action:"Read the request and confirm its urgency with the customer."};
  }
  return best[0];
}
