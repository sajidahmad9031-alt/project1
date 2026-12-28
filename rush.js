// rush.js
const SPEAKER_ID = 10;
const CLIENTS = 12;

const requests = Array.from({ length: CLIENTS }, () =>
  fetch("http://localhost:3000/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: [{ id: SPEAKER_ID, qty: 1 }] }),
  })
);

const responses = await Promise.all(requests);
const sold = responses.filter((r) => r.status === 201).length;
const refused = responses.length - sold;

const productRes = await fetch(`http://localhost:3000/api/products/${SPEAKER_ID}`);
const speaker = await productRes.json();

console.log(
  `${CLIENTS} customers want 1 speaker each. Sold: ${sold}, refused: ${refused}, left: ${speaker.stock}`
);