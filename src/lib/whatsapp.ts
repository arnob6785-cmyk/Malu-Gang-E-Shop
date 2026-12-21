export function buildWhatsAppLink(rawNumber: string, message: string): string {
  const digits = rawNumber.replace(/\D/g, '') || '8801700000000';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildListingWhatsAppMessage(params: {
  storeName: string;
  title: string;
  game: string;
  priceFormatted: string;
  listingId: string;
}): string {
  return [
    `Hello ${params.storeName},`,
    `I'm interested in buying: ${params.title}`,
    `Game: ${params.game}`,
    `Price: ${params.priceFormatted}`,
    `Ref ID: ${params.listingId}`,
    `Please confirm availability and next steps.`,
  ].join('\n');
}

export function buildOrderWhatsAppMessage(params: {
  storeName: string;
  orderId: string;
  listingTitle: string;
  quantity: number;
  totalFormatted: string;
  gamePlayerId: string;
  paymentMethod: string;
}): string {
  return [
    `Hello ${params.storeName},`,
    `I just placed order #${params.orderId.slice(0, 8).toUpperCase()}`,
    `Item: ${params.listingTitle} (x${params.quantity})`,
    `Total: ${params.totalFormatted}`,
    `Player UID / IGN: ${params.gamePlayerId}`,
    `Payment: ${params.paymentMethod}`,
    `Please proceed with verification and delivery.`,
  ].join('\n');
}
