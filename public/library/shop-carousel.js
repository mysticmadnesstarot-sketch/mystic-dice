// The same in-app product carousel, with library attribution on shop referrals.
import { renderDeckShop } from '/cards/data/shop.js?v=65';

const carousel = document.getElementById('library-shop-carousel');
if (carousel) {
  renderDeckShop(carousel, null);
  const heading = carousel.querySelector('.ds-head h3');
  if (heading) {
    const title = document.createElement('h2');
    title.textContent = heading.textContent;
    heading.replaceWith(title);
  }
  const row = carousel.querySelector('.ds-row');
  if (row) {
    row.tabIndex = 0;
    row.setAttribute('role', 'region');
    row.setAttribute('aria-label', 'Shop our physical divination tools');
  }
  for (const link of carousel.querySelectorAll('a[href]')) {
    const url = new URL(link.href);
    url.searchParams.set('utm_source', 'library');
    url.searchParams.set('utm_medium', 'web');
    link.href = url.toString();
  }
}
