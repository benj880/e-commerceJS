/*
 * @author Orinoco Team
 * @version 1.0.0
 */


const API_BASE_URL = 'http://localhost:3000/api';


const CATEGORIES = {
  cameras: { endpoint: '/cameras', orderEndpoint: '/cameras/order' },
  teddies: { endpoint: '/teddies', orderEndpoint: '/teddies/order' },
  furniture: { endpoint: '/furniture', orderEndpoint: '/furniture/order' }
};


const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/**
 * @param {number} priceInCents 
 * @returns {string} 
 */
function formatPrice(priceInCents) {
  return (priceInCents / 100).toFixed(2).replace('.', ',') + ' €';
}

/**
 * @returns {Array} 
 */
function getCart() {
  var cart = localStorage.getItem('orinoco_cart');
  return cart ? JSON.parse(cart) : [];
}

/**
 * @param {Array} cart 
 */
function saveCart(cart) {
  localStorage.setItem('orinoco_cart', JSON.stringify(cart));
}


function updateCartBadge() {
  var cart = getCart();
  var totalItems = cart.reduce(function (total, item) {
    return total + item.quantity;
  }, 0);
  var badge = document.getElementById('cart-badge');
  if (badge) {
    badge.textContent = totalItems;
  }
}

function displayCart() {
  var cart = getCart();
  var emptyCart = document.getElementById('empty-cart');
  var cartContent = document.getElementById('cart-content');
  var cartItems = document.getElementById('cart-items');


  if (cart.length === 0) {
    emptyCart.style.display = 'block';
    cartContent.style.display = 'none';
    return;
  }
  emptyCart.style.display = 'none';
  cartContent.style.display = 'grid';

  cartItems.innerHTML = '';

  var totalPrice = 0;

  cart.forEach(function (item, index) {
    var itemTotal = item.price * item.quantity;
    totalPrice += itemTotal;

    var cartItem = document.createElement('div');
    cartItem.className = 'cart-item fade-in';

    cartItem.innerHTML =
      '<img class="cart-item-image" src="' + item.imageUrl + '" alt="' + item.name + '">' +
      '<div class="cart-item-info">' +
      '<h3 class="cart-item-name">' + item.name + '</h3>' +
      '<p class="cart-item-option">Option : ' + item.selectedOption + '</p>' +
      '<p class="cart-item-quantity">Quantité : ' + item.quantity + '</p>' +
      '</div>' +
      '<span class="cart-item-price">' + formatPrice(itemTotal) + '</span>' +
      '<button class="cart-item-remove" id="remove-item-' + index + '" title="Supprimer cet article">✕</button>';

    var removeBtn = cartItem.querySelector('.cart-item-remove');
    removeBtn.addEventListener('click', function () {
      removeFromCart(index);
    });
    cartItems.appendChild(cartItem);
  });

  document.getElementById('total-price').textContent = formatPrice(totalPrice);
}

/**
 * @param {number} index 
 */
function removeFromCart(index) {
  var cart = getCart();
  cart.splice(index, 1);
  saveCart(cart);
  updateCartBadge();
  displayCart();
}

/**
 * @param {Array} cart 
 */
function clearCart() {
  localStorage.removeItem('orinoco_cart');
  updateCartBadge();
  displayCart();
}


/** 
 * @returns {Object|null} 
 */
function validateForm() {
  var isValid = true;
  var firstName = document.getElementById('firstName').value.trim();
  var lastName = document.getElementById('lastName').value.trim();
  var address = document.getElementById('address').value.trim();
  var city = document.getElementById('city').value.trim();
  var email = document.getElementById('email').value.trim();

  clearFormErrors();

  if (typeof firstName !== 'string' || firstName.length === 0) {
    showFieldError('firstName', 'Le prénom est requis.');
    isValid = false;
  } else if (firstName.length < 2) {
    showFieldError('firstName', 'Le prénom doit contenir au moins 2 caractères.');
    isValid = false;
  }

  if (typeof lastName !== 'string' || lastName.length === 0) {
    showFieldError('lastName', 'Le nom est requis.');
    isValid = false;
  } else if (lastName.length < 2) {
    showFieldError('lastName', 'Le nom doit contenir au moins 2 caractères.');
    isValid = false;
  }

  if (typeof address !== 'string' || address.length === 0) {
    showFieldError('address', 'L\'adresse est requise.');
    isValid = false;
  } else if (address.length < 5) {
    showFieldError('address', 'L\'adresse doit contenir au moins 5 caractères.');
    isValid = false;
  }

  if (typeof city !== 'string' || city.length === 0) {
    showFieldError('city', 'La ville est requise.');
    isValid = false;
  } else if (city.length < 2) {
    showFieldError('city', 'La ville doit contenir au moins 2 caractères.');
    isValid = false;
  }

  if (typeof email !== 'string' || email.length === 0) {
    showFieldError('email', 'L\'email est requis.');
    isValid = false;
  } else if (!EMAIL_REGEX.test(email)) {
    showFieldError('email', 'Veuillez entrer une adresse email valide.');
    isValid = false;
  }

  if (!isValid) {
    return null;
  }
  return {
    firstName: firstName,
    lastName: lastName,
    address: address,
    city: city,
    email: email
  };
}

/**
 * @param {string} fieldName 
 * @param {string} message 
 */
function showFieldError(fieldName, message) {
  var formGroup = document.getElementById('form-group-' + fieldName.toLowerCase());
  if (formGroup) {
    formGroup.classList.add('error');
  }
  var errorText = document.getElementById('error-' + fieldName);
  if (errorText) {
    errorText.textContent = message;
  }
}

/**
 * @param {string} fieldName 
 * @param {string} message 
 */
function clearFormErrors() {
  var formGroups = document.querySelectorAll('.form-group');
  formGroups.forEach(function (group) {
    group.classList.remove('error');
  });

  var errorTexts = document.querySelectorAll('.error-text');
  errorTexts.forEach(function (text) {
    text.textContent = '';
  });
  document.getElementById('form-global-error').style.display = 'none';
}

/**
 * @param {Object} contact 
 * @returns {Promise<Object>} 
 */
function submitOrder(contact) {
  var cart = getCart();

  var ordersByCategory = {};

  cart.forEach(function (item) {
    if (!ordersByCategory[item.category]) {
      ordersByCategory[item.category] = [];
    }
    for (var i = 0; i < item.quantity; i++) {
      ordersByCategory[item.category].push(String(item.id));
    }
  });
  var orderPromises = [];

  Object.keys(ordersByCategory).forEach(function (category) {
    var categoryConfig = CATEGORIES[category];

    if (!categoryConfig) {
      return;
    }

    var payload = {
      contact: contact,
      products: ordersByCategory[category]
    };
    if (typeof payload.contact !== 'object' ||
      typeof payload.contact.firstName !== 'string' ||
      typeof payload.contact.lastName !== 'string' ||
      typeof payload.contact.address !== 'string' ||
      typeof payload.contact.city !== 'string' ||
      typeof payload.contact.email !== 'string') {
      console.error('Erreur : le contact ne contient pas les champs requis.');
      return;
    }

    if (!Array.isArray(payload.products)) {
      console.error('Erreur : products doit être un tableau.');
      return;
    }
    var allStrings = payload.products.every(function (id) {
      return typeof id === 'string';
    });
    if (!allStrings) {
      console.error('Erreur : chaque product_id doit être une string.');
      return;
    }

    var orderPromise = new Promise(function (resolve, reject) {
      fetch(API_BASE_URL + categoryConfig.orderEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })
        .then(function (response) {
          if (!response.ok) {
            reject(new Error('Erreur lors de la commande (HTTP ' + response.status + ')'));
            return;
          }
          return response.json();
        })
        .then(function (data) {
          if (data) {
            resolve(data);
          }
        })
        .catch(function (error) {
          reject(error);
        });
    });

    orderPromises.push(orderPromise);
  });

  return Promise.all(orderPromises);
}


function initializeCartEvents() {
  var clearBtn = document.getElementById('clear-cart-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (confirm('Êtes-vous sûr de vouloir vider votre panier ?')) {
        clearCart();
      }
    });
  }

  var orderForm = document.getElementById('order-form');
  if (orderForm) {
    orderForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var contact = validateForm();
      if (!contact) {
        return;
      }

      var cart = getCart();
      if (cart.length === 0) {
        document.getElementById('form-global-error').textContent =
          'Votre panier est vide. Ajoutez des produits avant de commander.';
        document.getElementById('form-global-error').style.display = 'block';
        return;
      }

      var submitBtn = document.getElementById('submit-order-btn');
      submitBtn.disabled = true;
      submitBtn.textContent = '⏳ Envoi en cours...';
      var totalPrice = cart.reduce(function (total, item) {
        return total + (item.price * item.quantity);
      }, 0);

      submitOrder(contact)
        .then(function (results) {
          var orderId = results[0].orderId;

          var orderInfo = {
            orderId: orderId,
            totalPrice: totalPrice
          };
          localStorage.setItem('orinoco_last_order', JSON.stringify(orderInfo));

          localStorage.removeItem('orinoco_cart');

          window.location.href = 'confirmation.html';
        })
        .catch(function (error) {
          console.error('Erreur lors de l\'envoi de la commande :', error);
          document.getElementById('form-global-error').textContent =
            'Une erreur est survenue lors de l\'envoi de votre commande. Veuillez réessayer.';
          document.getElementById('form-global-error').style.display = 'block';
          submitBtn.disabled = false;
          submitBtn.textContent = '✅ Passer la commande';
        });
    });
  }
}


document.addEventListener('DOMContentLoaded', function () {
  updateCartBadge();
  displayCart();
  initializeCartEvents();
});
