// Delivery price rules, shared by the server (api/order.js) and the app (CheckoutPage), so the
// customer sees exactly the price the order will have.
//   • deliveryPerKm > 0 and the distance is known → whole km rounded up × price per km (at least 1 km)
//   • otherwise the flat deliveryFee
//   • free from freeDeliveryFrom ₽ of food within deliveryRadiusKm, from freeDeliveryFarFrom ₽ beyond it
export function deliveryQuote(settings, subtotal, km) {
  const radius = Number(settings.deliveryRadiusKm) || 0;
  const perKm = Number(settings.deliveryPerKm) || 0;
  const known = km != null && Number.isFinite(km);
  const far = known && radius > 0 && km > radius;
  const freeFrom = Number(far ? settings.freeDeliveryFarFrom : settings.freeDeliveryFrom) || 0;
  const billedKm = known ? Math.max(1, Math.ceil(km - 0.05)) : null;
  let fee = perKm > 0 && known ? billedKm * perKm : Number(settings.deliveryFee) || 0;
  const free = freeFrom > 0 && subtotal >= freeFrom;
  if (free) fee = 0;
  return {
    fee: Math.round(fee),
    far,
    free,
    freeFrom,
    byKm: perKm > 0 && known,
    billedKm,
    // per-km price is on but the distance is unknown: the flat price is used, staff may correct it
    unknownKm: perKm > 0 && !known,
  };
}
