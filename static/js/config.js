/* Store settings. Edit this file to connect the site to your own services. */
window.RITU = window.RITU || {};

RITU.config = {
  currency: 'INR',
  locale: 'en-IN',

  // Delivery charges, in rupees.
  freeShippingFrom: 999,
  standardShipping: 60,
  expressShipping: 140,
  giftBoxFee: 150,

  contactEmail: 'hello@ritu.example',

  /*
   * Backend endpoints. Each one receives a JSON POST.
   * While a value is null the site runs in demo mode: the data stays in
   * this browser and the visitor is told that nothing was sent.
   * Your server must recalculate prices from its own catalogue; never
   * trust totals that arrive from a browser.
   */
  endpoints: {
    order: '/api/orders',
    contact: '/api/contact',
    newsletter: '/api/newsletter'
  }
};
