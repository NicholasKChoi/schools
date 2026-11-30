export default function localFont({ variable }: { variable: string }) {
  const name = variable.replace(/^--/, "");
  return { className: `${name}-class`, variable: `${name}-variable`, style: { fontFamily: name } };
}
