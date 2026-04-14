/**
 * @author Orinoco Team
 * @version 1.0.0
 */


/**
 * @param {number} priceInCents
 * @returns {string}
 */
function formatPrice(priceInCents) {
  return (priceInCents / 100).toFixed(2).replace('.', ',') + ' €';
}


function updateCartBadge() {
  var cart = localStorage.getItem('orinoco_cart');
  var cartArray = cart ? JSON.parse(cart) : [];
  var totalItems = cartArray.reduce(function (total, item) {
    return total + item.quantity;
  }, 0);
  var badge = document.getElementById('cart-badge');
  if (badge) {
    badge.textContent = totalItems;
  }
}



function displayConfirmation() {
  var orderInfoJson = localStorage.getItem('orinoco_last_order');

  if (!orderInfoJson) {
    document.getElementById('confirmation-title').textContent = 'Aucune commande trouvée';
    document.getElementById('confirmation-subtitle').textContent =
      'Veuillez passer une commande avant d\'accéder à cette page.';
    document.getElementById('order-id').textContent = '—';
    document.getElementById('confirmation-total-price').textContent = '—';
    return;
  }

  var orderInfo = JSON.parse(orderInfoJson);

  var orderIdElement = document.getElementById('order-id');
  if (orderIdElement && orderInfo.orderId) {
    orderIdElement.textContent = orderInfo.orderId;
  }

  var totalPriceElement = document.getElementById('confirmation-total-price');
  if (totalPriceElement && orderInfo.totalPrice !== undefined) {
    totalPriceElement.textContent = formatPrice(orderInfo.totalPrice);
  }

  localStorage.removeItem('orinoco_last_order');
}

document.addEventListener('DOMContentLoaded', function () {
  updateCartBadge();
  displayConfirmation();
});
