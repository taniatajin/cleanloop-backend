let counter = 0;

export function generateRequestNumber(): string {
  counter = (counter + 1) % 1000000;
  const year = new Date().getFullYear();
  const seq = String(counter).padStart(6, "0");
  return `CL-${year}-${seq}${Math.floor(Math.random() * 10)}`;
}
